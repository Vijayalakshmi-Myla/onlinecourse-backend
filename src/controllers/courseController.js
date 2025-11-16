import { supabase } from "../config/supabase.js";

/* ===========================================================
   GET ALL COURSES — Public endpoint (shows all available)
   =========================================================== */
export const getAllCourses = async (req, res) => {
  try {
    const { data: courses, error } = await supabase
      .from("courses")
      .select("id, title, description, price, is_published, created_at")
      .order("created_at", { ascending: false });

    if (error) throw error;

    // Optional: filter only published courses
    const publishedCourses = courses.filter((c) => c.is_published !== false);

    res.status(200).json(publishedCourses);
  } catch (err) {
    console.error("Error fetching courses:", err);
    res.status(500).json({ error: err.message });
  }
};

/* ===========================================================
   GET COURSE BY ID — Used for course detail page
   =========================================================== */
export const getCourseById = async (req, res) => {
  try {
    const { id } = req.params;

    const { data: course, error: courseError } = await supabase
      .from("courses")
      .select("id, title, description, price, instructor_id")
      .eq("id", id)
      .single();

    if (courseError || !course)
      return res.status(404).json({ error: "Course not found" });

    // Fetch videos (your "lessons")
    const { data: videos, error: videosError } = await supabase
      .from("videos")
      .select("id, title, duration, video_url, order_index")
      .eq("course_id", id)
      .order("order_index", { ascending: true });

    if (videosError) throw videosError;

    // Return in the format your frontend expects
    res.status(200).json({
      course,
      lessons: videos,
    });

  } catch (err) {
    console.error("Error fetching course by ID:", err);
    res.status(500).json({ error: err.message });
  }
};
