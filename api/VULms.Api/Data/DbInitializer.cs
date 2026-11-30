using Microsoft.EntityFrameworkCore;
using VULms.Api.Models;
using VULms.Api.Services;

namespace VULms.Api.Data;

public static class DbInitializer
{
    public static void Seed(AppDbContext db)
    {
        if (!db.Users.Any())
        {
            db.Users.AddRange(
                new AppUser
                {
                    FullName = "VU Administrator",
                    Email = "admin@vu.edu.pk",
                    PasswordHash = PasswordHasher.Hash("Admin@123"),
                    Role = "Admin",
                },
                new AppUser
                {
                    FullName = "Dr. Ayesha Khan",
                    Email = "instructor@vu.edu.pk",
                    PasswordHash = PasswordHasher.Hash("Teach@123"),
                    Role = "Instructor",
                },
                new AppUser
                {
                    FullName = "Ali Raza",
                    Email = "student@vu.edu.pk",
                    PasswordHash = PasswordHasher.Hash("Learn@123"),
                    Role = "Student",
                },
                new AppUser
                {
                    FullName = "Sara Ahmed",
                    Email = "sara@vu.edu.pk",
                    PasswordHash = PasswordHasher.Hash("Learn@123"),
                    Role = "Student",
                });
            db.SaveChanges();
        }

        if (db.Courses.Any())
        {
            return;
        }

        var admin = db.Users.First(u => u.Role == "Admin");
        var instructor = db.Users.First(u => u.Role == "Instructor");
        var student = db.Users.First(u => u.Email == "student@vu.edu.pk");
        var sara = db.Users.First(u => u.Email == "sara@vu.edu.pk");

        var c1 = NewCourse("Introduction to Computer Science", "Foundations of computing, problem solving, and programming thinking.", "Computer Science", "#1565C0", instructor.Id);
        var c2 = NewCourse("Data Structures & Algorithms", "Linear and non-linear structures, complexity analysis, and core algorithms.", "Computer Science", "#2E7D32", instructor.Id);
        var c3 = NewCourse("Database Systems", "Relational model, SQL, normalization, transactions, and database design.", "Information Systems", "#AD1457", instructor.Id);
        var c4 = NewCourse("Web Engineering", "Modern web application architecture, UI design, APIs, and deployment.", "Software Engineering", "#6A1B9A", instructor.Id);

        db.Courses.AddRange(c1, c2, c3, c4);
        db.SaveChanges();

        var lessons = new[]
        {
            NewLesson(c1.Id, "What is Computer Science?", "Computer Science is the study of computation, algorithms, and systems.", 1, 20),
            NewLesson(c1.Id, "Problem Solving Basics", "Break a problem into inputs, processing, and outputs before writing code.", 2, 25),
            NewLesson(c1.Id, "Thinking Algorithmically", "An algorithm is a finite, ordered set of steps that produces a result.", 3, 30),
            NewLesson(c2.Id, "Arrays and Lists", "Arrays store ordered collections. Lists allow dynamic resizing.", 1, 35),
            NewLesson(c2.Id, "Stacks and Queues", "Stacks use LIFO order; queues use FIFO order.", 2, 30),
            NewLesson(c2.Id, "Big-O Notation", "Big-O describes how resource use grows with input size.", 3, 40),
            NewLesson(c3.Id, "Relational Model", "Data is organized into tables with rows, columns, keys, and constraints.", 1, 30),
            NewLesson(c3.Id, "SQL Fundamentals", "Use SELECT, INSERT, UPDATE, and DELETE to work with relational data.", 2, 45),
            NewLesson(c3.Id, "Normalization", "Normalization reduces redundancy by organizing columns into tables.", 3, 35),
            NewLesson(c4.Id, "Web Architecture", "Browsers request resources from servers over HTTP and render HTML/CSS/JS.", 1, 25),
            NewLesson(c4.Id, "Component UI Design", "Components are reusable UI building blocks with clear inputs and outputs.", 2, 30),
            NewLesson(c4.Id, "REST APIs", "REST APIs expose resources through predictable HTTP endpoints.", 3, 35),
        };

        db.Lessons.AddRange(lessons);
        db.SaveChanges();

        db.Enrollments.AddRange(
            new Enrollment { CourseId = c1.Id, StudentId = student.Id },
            new Enrollment { CourseId = c2.Id, StudentId = student.Id },
            new Enrollment { CourseId = c3.Id, StudentId = student.Id },
            new Enrollment { CourseId = c4.Id, StudentId = sara.Id });

        db.LessonCompletions.AddRange(
            new LessonCompletion { LessonId = lessons[0].Id, StudentId = student.Id },
            new LessonCompletion { LessonId = lessons[1].Id, StudentId = student.Id },
            new LessonCompletion { LessonId = lessons[3].Id, StudentId = student.Id });

        var a1 = NewAssignment(c1.Id, "Problem Solving Worksheet", "Solve the five given problems and explain your approach.", new DateTime(2026, 12, 15, 23, 59, 0, DateTimeKind.Utc));
        var a2 = NewAssignment(c2.Id, "Array and Stack Practice", "Implement the requested operations and analyze their complexity.", new DateTime(2026, 12, 20, 23, 59, 0, DateTimeKind.Utc));
        var a3 = NewAssignment(c3.Id, "SQL Schema Design", "Design a normalized schema for the given library scenario.", new DateTime(2026, 12, 25, 23, 59, 0, DateTimeKind.Utc));
        var a4 = NewAssignment(c4.Id, "Build a Component Library", "Create three reusable UI components with clear APIs.", new DateTime(2026, 12, 28, 23, 59, 0, DateTimeKind.Utc));

        db.Assignments.AddRange(a1, a2, a3, a4);
        db.SaveChanges();

        db.Submissions.AddRange(
            new Submission
            {
                AssignmentId = a1.Id,
                StudentId = student.Id,
                Content = "I solved all five problems and attached my reasoning.",
                SubmittedAt = new DateTime(2026, 11, 20, 10, 30, 0, DateTimeKind.Utc),
                Score = 88,
                Feedback = "Good work. Review problem 4.",
                GradedAt = new DateTime(2026, 11, 22, 12, 0, 0, DateTimeKind.Utc),
            },
            new Submission
            {
                AssignmentId = a2.Id,
                StudentId = student.Id,
                Content = "Implementation and complexity notes are included.",
                SubmittedAt = new DateTime(2026, 11, 26, 9, 15, 0, DateTimeKind.Utc),
            },
            new Submission
            {
                AssignmentId = a4.Id,
                StudentId = sara.Id,
                Content = "Button, Card, and Modal components are ready.",
                SubmittedAt = new DateTime(2026, 11, 27, 14, 45, 0, DateTimeKind.Utc),
            });

        var q1 = NewQuiz(c1.Id, "CS Basics Quiz", "Short quiz on introductory concepts.");
        var q2 = NewQuiz(c2.Id, "Data Structures Quiz", "Check your understanding of core structures.");
        var q3 = NewQuiz(c3.Id, "SQL Basics Quiz", "Basic relational database questions.");

        db.Quizzes.AddRange(q1, q2, q3);
        db.SaveChanges();

        db.QuizQuestions.AddRange(
            NewQuestion(q1.Id, "Which structure follows LIFO order?", "Queue", "Stack", "Array", "Tree", "B", 1),
            NewQuestion(q1.Id, "What does algorithm mean?", "A finite step-by-step procedure", "A programming language", "A database table", "A computer part", "A", 2),
            NewQuestion(q1.Id, "Which of these is an output device?", "Keyboard", "Mouse", "Monitor", "Scanner", "C", 3),
            NewQuestion(q2.Id, "What is the average access time of an array by index?", "O(1)", "O(n)", "O(log n)", "O(n²)", "A", 1),
            NewQuestion(q2.Id, "Which structure follows FIFO order?", "Stack", "Queue", "Tree", "Graph", "B", 2),
            NewQuestion(q2.Id, "Big-O notation describes…", "Memory color", "Growth of resource use", "Network speed", "File size", "B", 3),
            NewQuestion(q3.Id, "Which SQL clause filters rows?", "WHERE", "ORDER BY", "GROUP BY", "JOIN", "A", 1),
            NewQuestion(q3.Id, "Which key uniquely identifies a row?", "Foreign key", "Primary key", "Index key", "Check key", "B", 2),
            NewQuestion(q3.Id, "Normalization mainly reduces…", "Security", "Redundancy", "Latency", "Backup size", "B", 3));

        db.QuizAttempts.AddRange(
            new QuizAttempt
            {
                QuizId = q1.Id,
                StudentId = student.Id,
                Score = 3,
                MaxScore = 3,
                StartedAt = new DateTime(2026, 11, 21, 8, 0, 0, DateTimeKind.Utc),
                CompletedAt = new DateTime(2026, 11, 21, 8, 6, 0, DateTimeKind.Utc),
            },
            new QuizAttempt
            {
                QuizId = q2.Id,
                StudentId = student.Id,
                Score = 2,
                MaxScore = 3,
                StartedAt = new DateTime(2026, 11, 24, 8, 0, 0, DateTimeKind.Utc),
                CompletedAt = new DateTime(2026, 11, 24, 8, 8, 0, DateTimeKind.Utc),
            },
            new QuizAttempt
            {
                QuizId = q1.Id,
                StudentId = sara.Id,
                Score = 2,
                MaxScore = 3,
                StartedAt = new DateTime(2026, 11, 25, 8, 0, 0, DateTimeKind.Utc),
                CompletedAt = new DateTime(2026, 11, 25, 8, 5, 0, DateTimeKind.Utc),
            });

        db.Announcements.AddRange(
            new Announcement
            {
                Title = "Welcome to VU LMS",
                Body = "The new learning portal is live. Explore your courses and check the announcement board regularly.",
                TargetRole = "All",
                AuthorId = admin.Id,
                CreatedAt = new DateTime(2026, 11, 1, 9, 0, 0, DateTimeKind.Utc),
            },
            new Announcement
            {
                Title = "Assignment Deadline Reminder",
                Body = "Please submit pending assignments before the due date shown in your course page.",
                TargetRole = "Student",
                AuthorId = instructor.Id,
                CreatedAt = new DateTime(2026, 11, 25, 11, 0, 0, DateTimeKind.Utc),
            },
            new Announcement
            {
                Title = "Instructor Meeting",
                Body = "Faculty meeting scheduled for Friday at 2:00 PM in the main conference room.",
                TargetRole = "Instructor",
                AuthorId = admin.Id,
                CreatedAt = new DateTime(2026, 11, 27, 15, 0, 0, DateTimeKind.Utc),
            });

        db.SaveChanges();
    }

    private static Course NewCourse(string title, string description, string category, string color, int instructorId)
        => new()
        {
            Title = title,
            Description = description,
            Category = category,
            CoverColor = color,
            InstructorId = instructorId,
        };

    private static Lesson NewLesson(int courseId, string title, string content, int sortOrder, int duration)
        => new()
        {
            CourseId = courseId,
            Title = title,
            Content = content,
            SortOrder = sortOrder,
            DurationMinutes = duration,
        };

    private static Assignment NewAssignment(int courseId, string title, string description, DateTime dueDate)
        => new()
        {
            CourseId = courseId,
            Title = title,
            Description = description,
            DueDate = dueDate,
            MaxScore = 100,
        };

    private static Quiz NewQuiz(int courseId, string title, string description)
        => new()
        {
            CourseId = courseId,
            Title = title,
            Description = description,
        };

    private static QuizQuestion NewQuestion(
        int quizId,
        string prompt,
        string a,
        string b,
        string c,
        string d,
        string correct,
        int sortOrder)
        => new()
        {
            QuizId = quizId,
            Prompt = prompt,
            OptionA = a,
            OptionB = b,
            OptionC = c,
            OptionD = d,
            CorrectOption = correct,
            Points = 1,
            SortOrder = sortOrder,
        };
}
