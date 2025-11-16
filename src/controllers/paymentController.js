import Stripe from 'stripe';
import { supabase } from '../config/supabase.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// ----------------------------------------------------
// 1. Create Stripe Checkout Session
// ----------------------------------------------------
export const createCheckoutSession = async (req, res) => {
  try {
    const { courseId } = req.body;
    const userId = req.user.id;

    const { data: course, error: courseError } = await supabase
      .from('courses')
      .select('id, title, price')
      .eq('id', courseId)
      .single();

    if (courseError || !course)
      return res.status(404).json({ error: 'Course not found' });

    if (!course.price || course.price <= 0)
      return res.status(400).json({ error: 'Invalid course price' });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      customer_email: req.user.email,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: { name: course.title },
            unit_amount: Math.round(course.price * 100),
          },
          quantity: 1,
        },
      ],
      success_url: `${process.env.NEXT_PUBLIC_FRONTEND_URL}/courses/${course.id}`,
      cancel_url: `${process.env.NEXT_PUBLIC_FRONTEND_URL}/dashboard/student`,
      metadata: { userId, courseId },
    });

    res.json({ url: session.url });
  } catch (err) {
    console.error('Stripe Checkout Error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ----------------------------------------------------
// 2. Handle Stripe Webhook
// ----------------------------------------------------
export const handleStripeWebhook = async (req, res) => {
  let event;

  try {
    const signature = req.headers['stripe-signature'];

    event = stripe.webhooks.constructEvent(
      req.body, 
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('❌ Webhook signature error:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Process successful payment
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;

    const userId = session.metadata.userId;
    const courseId = session.metadata.courseId;
    const amountTotal = session.amount_total / 100;

    try {
      // Store payment record
      const { error: paymentError } = await supabase
        .from('payments')
        .insert({
          user_id: userId,
          course_id: courseId,
          amount: amountTotal,
          stripe_session_id: session.id,
          payment_status: 'paid',
        });

      if (paymentError) throw paymentError;

      // Grant course access
      const { error: enrollmentError } = await supabase
        .from('enrollments')
        .insert({
          user_id: userId,
          course_id: courseId,
        });

      if (enrollmentError) throw enrollmentError;

      console.log(`Payment processed for user ${userId}, course ${courseId}`);
    } catch (err) {
      console.error('Database error in webhook:', err);
      return res.status(500).send('Webhook DB error');
    }
  }

  res.json({ received: true });
};

// ----------------------------------------------------
// 3. Get User Payments
// ----------------------------------------------------
export const getUserPayments = async (req, res) => {
  try {
    const userId = req.user.id;

    const { data, error } = await supabase
      .from('payments')
      .select(`
        id,
        amount,
        payment_status,
        created_at,
        course:course_id ( id, title )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ payments: data });
  } catch (err) {
    console.error('Get Payments Error:', err);
    res.status(500).json({ error: err.message });
  }
};
