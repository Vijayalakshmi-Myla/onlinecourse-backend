import { supabase } from '../config/supabase.js';

export const getAllUsers = async (req, res) => {
  const { data, error } = await supabase.from('users').select('id, email, role');
  if (error) return res.status(400).json({ error });
  res.json(data);
};

export const getPlatformStats = async (req, res) => {
  const { count: usersCount } = await supabase.from('users').select('*', { count: 'exact', head: true });
  const { count: coursesCount } = await supabase.from('courses').select('*', { count: 'exact', head: true });
  res.json({ usersCount, coursesCount });
};

export const getAdminStats = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "Access denied: Admins only" });
    }

    // Fetch counts
    const [{ count: totalUsers }, { count: totalCourses }, { data: payments, error: payErr }] =
      await Promise.all([
        supabase.from("users").select("id", { count: "exact", head: true }),
        supabase.from("courses").select("id", { count: "exact", head: true }),
        supabase.from("payments").select("amount"),
      ]);

    if (payErr) throw payErr;

    const totalRevenue =
      payments?.reduce((sum, p) => sum + (p.amount || 0), 0) / 100 || 0;

    res.json({
      totalUsers: totalUsers || 0,
      totalCourses: totalCourses || 0,
      totalRevenue,
    });
  } catch (err) {
    console.error("Error fetching admin stats:", err);
    res.status(500).json({ error: err.message });
  }
};


export const getAllCourses = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "Access denied: Admins only" });
    }

    const { data: courses, error } = await supabase
      .from("courses")
      .select(`
        id,
        title,
        description,
        instructor_id,
        created_at,
        users:instructor_id ( email )
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const formatted = courses.map((c) => ({
      id: c.id,
      title: c.title,
      description: c.description,
      instructor_id: c.instructor_id,
      instructor_email: c.users.email || "Unknown",
      created_at: c.created_at,
    }));

    res.json(formatted);
  } catch (err) {
    console.error("Error fetching all courses:", err);
    res.status(500).json({ error: err.message });
  }
};
