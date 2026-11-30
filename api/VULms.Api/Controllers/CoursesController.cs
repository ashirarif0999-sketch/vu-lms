using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VULms.Api.Data;
using VULms.Api.Models;
using VULms.Api.Services;

namespace VULms.Api.Controllers;

[ApiController]
[Route("api")]
public class CoursesController(AppDbContext db) : ControllerBase
{
    [HttpGet("courses")]
    [Authorize]
    public async Task<ActionResult<IReadOnlyList<CourseDto>>> GetCourses([FromQuery] string? search, [FromQuery] string? category)
    {
        var dtos = await BuildCourseDtos();
        var query = dtos.AsEnumerable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(c =>
                c.Title.ToLower().Contains(term) ||
                c.Description.ToLower().Contains(term) ||
                c.Category.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(category))
        {
            query = query.Where(c => c.Category.Equals(category, StringComparison.OrdinalIgnoreCase));
        }

        return Ok(query.OrderBy(c => c.Id).ToList());
    }

    [HttpGet("courses/{id:int}")]
    [Authorize]
    public async Task<ActionResult<CourseDetailDto>> GetCourse(int id)
    {
        var userId = User.GetUserId();
        var role = User.GetUserRole();

        var course = await db.Courses
            .Include(c => c.Instructor)
            .Include(c => c.Lessons)
            .Include(c => c.Assignments)
            .Include(c => c.Quizzes).ThenInclude(q => q.Questions)
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == id);

        if (course is null)
        {
            return NotFound();
        }

        var completedLessonIds = role == "Student"
            ? await db.LessonCompletions
                .Where(lc => lc.StudentId == userId)
                .Select(lc => lc.LessonId)
                .ToListAsync()
            : [];

        var submissions = role == "Student"
            ? await db.Submissions
                .Where(s => s.StudentId == userId && s.AssignmentId > 0)
                .AsNoTracking()
                .ToListAsync()
            : [];

        var attempts = role == "Student"
            ? await db.QuizAttempts
                .Where(a => a.StudentId == userId)
                .AsNoTracking()
                .ToListAsync()
            : [];

        var lessons = course.Lessons
            .OrderBy(l => l.SortOrder)
            .Select(l => new LessonDto(
                l.Id,
                l.Title,
                l.Content,
                l.VideoUrl,
                l.SortOrder,
                l.DurationMinutes,
                completedLessonIds.Contains(l.Id)))
            .ToList();

        var assignments = course.Assignments
            .OrderBy(a => a.DueDate)
            .Select(a =>
            {
                var submission = submissions.FirstOrDefault(s => s.AssignmentId == a.Id);
                return new AssignmentDto(
                    a.Id,
                    a.Title,
                    a.Description,
                    a.DueDate,
                    a.MaxScore,
                    submission?.Score,
                    submission is not null);
            })
            .ToList();

        var quizzes = course.Quizzes
            .Select(q =>
            {
                var quizAttempts = attempts.Where(a => a.QuizId == q.Id).ToList();
                return new QuizSummaryDto(
                    q.Id,
                    q.Title,
                    q.Description,
                    q.Questions.Count,
                    quizAttempts.Count,
                    quizAttempts.Count == 0 ? null : quizAttempts.Max(a => a.Score));
            })
            .ToList();

        var isEnrolled = await db.Enrollments.AnyAsync(e => e.CourseId == id && e.StudentId == userId);
        var lessonCount = lessons.Count;
        var completedCount = lessons.Count(l => l.IsCompleted);
        var progress = lessonCount == 0 ? 0 : Math.Round(completedCount * 100.0 / lessonCount, 1);

        return Ok(new CourseDetailDto(
            course.Id,
            course.Title,
            course.Description,
            course.Category,
            course.CoverColor,
            course.Instructor.FullName,
            isEnrolled,
            progress,
            lessons,
            assignments,
            quizzes));
    }

    [HttpGet("my/courses")]
    [Authorize]
    public async Task<ActionResult<IReadOnlyList<CourseDto>>> MyCourses()
    {
        var userId = User.GetUserId();
        var role = User.GetUserRole();
        var all = await BuildCourseDtos();

        var mine = role == "Student"
            ? all.Where(c => c.IsEnrolled)
            : all.Where(c => c.InstructorName == User.GetUserName());

        return Ok(mine.OrderBy(c => c.Id).ToList());
    }

    [HttpPost("courses")]
    [Authorize(Roles = "Instructor,Admin")]
    public async Task<ActionResult<CourseDto>> CreateCourse(CreateCourseRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title))
        {
            return BadRequest(new { message = "Title is required." });
        }

        var course = new Course
        {
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            Category = string.IsNullOrWhiteSpace(request.Category) ? "General" : request.Category.Trim(),
            CoverColor = string.IsNullOrWhiteSpace(request.CoverColor) ? "#1565C0" : request.CoverColor.Trim(),
            InstructorId = User.GetUserId(),
        };

        db.Courses.Add(course);
        await db.SaveChangesAsync();

        var dtos = await BuildCourseDtos();
        return Ok(dtos.First(c => c.Id == course.Id));
    }

    [HttpPut("courses/{id:int}")]
    [Authorize(Roles = "Instructor,Admin")]
    public async Task<IActionResult> UpdateCourse(int id, CreateCourseRequest request)
    {
        var course = await db.Courses.FindAsync(id);
        if (course is null)
        {
            return NotFound();
        }

        course.Title = request.Title.Trim();
        course.Description = request.Description.Trim();
        course.Category = string.IsNullOrWhiteSpace(request.Category) ? course.Category : request.Category.Trim();
        course.CoverColor = string.IsNullOrWhiteSpace(request.CoverColor) ? course.CoverColor : request.CoverColor.Trim();

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("courses/{id:int}/enroll")]
    [Authorize(Roles = "Student")]
    public async Task<IActionResult> Enroll(int id)
    {
        var userId = User.GetUserId();
        if (!await db.Courses.AnyAsync(c => c.Id == id))
        {
            return NotFound();
        }

        if (await db.Enrollments.AnyAsync(e => e.CourseId == id && e.StudentId == userId))
        {
            return BadRequest(new { message = "You are already enrolled in this course." });
        }

        db.Enrollments.Add(new Enrollment { CourseId = id, StudentId = userId });
        await db.SaveChangesAsync();

        return Ok(new MessageResponse("Enrolled successfully."));
    }

    private async Task<List<CourseDto>> BuildCourseDtos()
    {
        var userId = User.GetUserId();

        var courses = await db.Courses
            .Include(c => c.Instructor)
            .Include(c => c.Lessons)
            .Include(c => c.Enrollments)
            .AsNoTracking()
            .ToListAsync();

        var completedLessonIds = await db.LessonCompletions
            .Where(lc => lc.StudentId == userId)
            .Select(lc => lc.LessonId)
            .ToListAsync();

        return courses.Select(c =>
        {
            var lessonCount = c.Lessons.Count;
            var completedCount = c.Lessons.Count(l => completedLessonIds.Contains(l.Id));
            var progress = lessonCount == 0 ? 0 : Math.Round(completedCount * 100.0 / lessonCount, 1);

            return new CourseDto(
                c.Id,
                c.Title,
                c.Description,
                c.Category,
                c.CoverColor,
                c.Instructor.FullName,
                lessonCount,
                c.Enrollments.Count,
                c.Enrollments.Any(e => e.StudentId == userId),
                progress);
        }).ToList();
    }
}
