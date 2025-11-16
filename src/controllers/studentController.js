import { supabase } from '../config/supabase.js';

/* ===========================================================
   GET MY COURSES — List enrolled courses and progress
   =========================================================== */
export const getMyCourses = async (req, res) => {
  try {
    const studentId = req.user.id;

    // Get all courses the student actually purchased
    const { data: payments, error: paymentError } = await supabase
      .from("payments")
      .select("course_id")
      .eq("user_id", studentId)
      .eq("payment_status", "completed");

    if (paymentError) throw paymentError;

    const enrolledIds = payments.map(p => p.course_id);

    // If no enrollments, return empty list
    if (enrolledIds.length === 0) {
      return res.status(200).json([]);
    }

    // Get details of enrolled courses
    const { data: courses, error: courseError } = await supabase
      .from("courses")
      .select("*")
      .in("id", enrolledIds);

    if (courseError) throw courseError;

    // Get the student's progress
    const { data: progress, error: progressError } = await supabase
      .from("progress")
      .select("*")
      .eq("user_id", studentId);

    if (progressError) throw progressError;

    // Build response
    const result = courses.map((course) => {
      const courseProgress = progress.filter(
        (p) => p.course_id === course.id
      );
      const completed = courseProgress.filter((p) => p.completed).length;
      const total = courseProgress.length;
      const percent = total ? Math.round((completed / total) * 100) : 0;

      return {
        course_id: course.id,
        course_title: course.title,
        description: course.description,
        progress: percent,
      };
    });

    res.status(200).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};


/* ===========================================================
   MARK VIDEO COMPLETED — Upsert progress record
   =========================================================== */
export const markVideoCompleted = async (req, res) => {
  try {
    const userId = req.user.id;
    const { video_id, course_id, progress_percent } = req.body;

    if (!video_id || !course_id) {
      return res
        .status(400)
        .json({ error: 'Missing video_id or course_id' });
    }

    const completed = progress_percent >= 100;

    const { data, error } = await supabase
      .from('progress')
      .upsert(
        [
          {
            user_id: userId,
            course_id,
            video_id,
            progress_percent: progress_percent || 0,
            completed,
          },
        ],
        { onConflict: 'user_id,video_id' }
      )
      .select();

    if (error) throw error;

    res.json({
      message: 'Progress updated successfully',
      progress: data,
    });
    console.log("marked videos:",progress)
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

/* ===========================================================
   GET COURSE PROGRESS — Fetch progress by course
   =========================================================== */
export const getCourseProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const { course_id } = req.params;
    console.log("user id in getcourseprogress: ",userId)

    if (!course_id)
      return res.status(400).json({ error: 'Missing course_id' });

    const { data, error } = await supabase
      .from('progress')
      .select('video_id, progress_percent, completed')
      .eq('user_id', userId)
      .eq('course_id', course_id);

    if (error) throw error;

    res.json({ course_id, progress: data });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

/* ===========================================================
   SUBMIT QUIZ — Calculate score and save result
   =========================================================== */
export const submitQuiz = async (req, res) => {
  try {
    const userId = req.user.id;
    const { course_id, quiz_id, answers } = req.body;
    console.log("userid in submitQuiz: ",userId)

    if (!course_id || !quiz_id || !answers) {
      return res
        .status(400)
        .json({ error: 'Missing course_id, quiz_id or answers' });
    }

    // Fetch correct answers
    const { data: quizData, error: quizError } = await supabase
      .from('quizzes')
      .select('id, questions')
      .eq('id', quiz_id)
      .single();

    if (quizError || !quizData) throw new Error('Quiz not found');

    const questions = quizData.questions; // assume JSON field

    // Calculate score
    let score = 0;
    questions.forEach((q, index) => {
      if (answers[index] && answers[index] === q.correct_answer) {
        score += 1;
      }
    });

    const total = questions.length;
    const percentage = Math.round((score / total) * 100);

    // Save results
    const { data, error } = await supabase
      .from('quiz_results')
      .upsert(
        [
          {
            user_id: userId,
            course_id,
            quiz_id,
            score,
            total,
            percentage,
            passed: percentage >= 60,
          },
        ],
        { onConflict: 'user_id,quiz_id' }
      )
      .select();

    if (error) throw error;

    res.json({
      message: 'Quiz submitted successfully',
      result: data[0],
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

/* ===========================================================
   GET QUIZ RESULTS — List all quiz results for the user
   =========================================================== */
export const getQuizResults = async (req, res) => {
  try {
    const userId = req.user.id;
    //console.log("user id in getQuizresults: ",userId)

    const { data, error } = await supabase
      .from('quiz_results')
      .select(
        'quiz_id, course_id, score, total, percentage, passed, taken_at'
      )
      .eq('user_id', userId)
      .order('taken_at', { ascending: false });

    if (error) throw error;

   res.status(200).json({ results: data });

  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};
