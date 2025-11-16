import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { supabase } from '../config/supabase.js';

export const signup = async (req, res) => {
  const { email, password, name, role } = req.body;
  try {
    const { data, error } = await supabase
      .from('users')
      .insert([{ email, password: await bcrypt.hash(password, 10), name, role }])
      .select();

    if (error) return res.status(400).json({ error: error.message });

    res.json({ message: 'User registered', user: data[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !data) return res.status(404).json({ error: 'User not found' });

    const match = await bcrypt.compare(password, data.password);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { id: data.id, email: data.email, role: data.role },
      process.env.JWT_SECRET,
      { expiresIn: '1H' }
    );

    
    const { password: _, ...safeUser } = data;

    res.json({
      token,
      user: safeUser, 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


// export const tokenverify = async (req, res) => {
//   try {
//     const token = req.headers.authorization?.split(' ')[1];
//     if (!token) return res.status(401).json({ error: 'No token' });

//     const user = verifyToken(token);
//     res.json({ user });
//   } catch (err) {
//     res.status(401).json({ error: 'Invalid token' });
//   }
// };
