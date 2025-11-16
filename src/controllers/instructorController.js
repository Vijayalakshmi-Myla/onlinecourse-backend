import { supabase } from "../config/supabase.js";

/**
 * Create a new course
 */
export const createCourse = async (req, res) => {
  try {
    const { title, description, price } = req.body;
    const instructorId = req.user.id;

    if (!title || !description) {
      return res.status(400).json({ error: "Title and description are required" });
    }

    const { data, error } = await supabase
      .from("courses")
      .insert([
        { 
          title, 
          description, 
          price: price || 0, 
          instructor_id: instructorId 
        }
      ])
      .select()
      .single();

    if (error) throw error;

    res.json({ message: "Course created successfully", course: data });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};


/**
 * Upload video metadata to videos table
 */
export const uploadVideo = async (req, res) => {
  try {
    const instructorId = req.user.id;

    const { course_id, title, video_url, duration } = req.body;

    if (!course_id || !title || !video_url) {
      return res.status(400).json({ error: "course_id, title, and video_url are required" });
    }

    // Optional: check if instructor owns the course
    const { data: course, error: courseError } = await supabase
      .from("courses")
      .select("id, instructor_id")
      .eq("id", course_id)
      .single();

    if (courseError || !course) throw new Error("Course not found");

    if (course.instructor_id !== instructorId && req.user.role !== "admin") {
      return res.status(403).json({ error: "Unauthorized: not your course" });
    }

    // Insert metadata into videos table
    const { data, error } = await supabase
      .from("videos")
      .insert([{ course_id, title, video_url, duration }])
      .select()
      .single();

    if (error) throw error;

    res.json({ message: "Video uploaded successfully", video: data });

  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};



/**
 * List all courses owned by the instructor
 */
export const listInstructorCourses = async (req, res) => {
  try {
    const instructorId = req.user.id;

    const { data, error } = await supabase
      .from("courses")
      .select("id, title, description, price, created_at")
      .eq("instructor_id", instructorId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

/**
 * Get course details WITH all videos (Instructor-restricted)
 */
export const courseDetails = async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const instructorId = req.user.id;

    // Step 1: Check course ownership
    const { data: course, error: courseError } = await supabase
      .from("courses")
      .select("*")
      .eq("id", courseId)
      .eq("instructor_id", instructorId)
      .single();

    if (courseError || !course) {
      return res.status(404).json({ error: "Course not found or not your course" });
    }

    // Step 2: Fetch all videos for that course
    const { data: videos, error: videoError } = await supabase
      .from("videos")
      .select("*")
      .eq("course_id", courseId)
      .order("order_index", { ascending: true });

    if (videoError) throw videoError;

    res.json({
      ...course,
      videos: videos || []
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


