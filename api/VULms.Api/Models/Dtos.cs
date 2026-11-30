namespace VULms.Api.Models;

public record LoginRequest(string Email, string Password);

public record RegisterRequest(
    string FullName,
    string Email,
    string Password,
    string Role = "Student");

public record AuthResponse(string Token, UserDto User);

public record UserDto(int Id, string FullName, string Email, string Role, bool IsActive);

public record CourseDto(
    int Id,
    string Title,
    string Description,
    string Category,
    string CoverColor,
    string InstructorName,
    int LessonCount,
    int EnrollmentCount,
    bool IsEnrolled,
    double Progress);

public record CourseDetailDto(
    int Id,
    string Title,
    string Description,
    string Category,
    string CoverColor,
    string InstructorName,
    bool IsEnrolled,
    double Progress,
    IReadOnlyList<LessonDto> Lessons,
    IReadOnlyList<AssignmentDto> Assignments,
    IReadOnlyList<QuizSummaryDto> Quizzes);

public record LessonDto(
    int Id,
    string Title,
    string Content,
    string? VideoUrl,
    int SortOrder,
    int DurationMinutes,
    bool IsCompleted);

public record AssignmentDto(
    int Id,
    string Title,
    string Description,
    DateTime DueDate,
    int MaxScore,
    int? MyScore,
    bool HasSubmitted);

public record QuizSummaryDto(
    int Id,
    string Title,
    string Description,
    int QuestionCount,
    int AttemptCount,
    int? BestScore);

public record QuizQuestionDto(
    int Id,
    string Prompt,
    string OptionA,
    string OptionB,
    string OptionC,
    string OptionD,
    int Points);

public record QuizDetailDto(
    int Id,
    string Title,
    string Description,
    IReadOnlyList<QuizQuestionDto> Questions);

public record QuizAnswerDto(int QuestionId, string Option);

public record SubmitQuizRequest(IReadOnlyList<QuizAnswerDto> Answers);

public record QuizResultDto(
    int Id,
    string QuizTitle,
    string StudentName,
    int Score,
    int MaxScore,
    DateTime CompletedAt);

public record CreateCourseRequest(
    string Title,
    string Description,
    string Category,
    string CoverColor = "#1565C0");

public record CreateLessonRequest(
    string Title,
    string Content,
    string? VideoUrl,
    int SortOrder,
    int DurationMinutes);

public record CreateAssignmentRequest(
    string Title,
    string Description,
    DateTime DueDate,
    int MaxScore = 100);

public record SubmitAssignmentRequest(string Content);

public record GradeSubmissionRequest(int Score, string? Feedback);

public record SubmissionDto(
    int Id,
    int AssignmentId,
    string AssignmentTitle,
    string StudentName,
    string Content,
    DateTime SubmittedAt,
    int? Score,
    string? Feedback);

public record CreateQuizRequest(
    string Title,
    string Description,
    IReadOnlyList<CreateQuizQuestionRequest> Questions);

public record CreateQuizQuestionRequest(
    string Prompt,
    string OptionA,
    string OptionB,
    string OptionC,
    string OptionD,
    string CorrectOption,
    int Points = 1,
    int SortOrder = 1);

public record AnnouncementDto(
    int Id,
    string Title,
    string Body,
    string TargetRole,
    string AuthorName,
    DateTime CreatedAt);

public record CreateAnnouncementRequest(string Title, string Body, string TargetRole = "All");

public record CreateUserRequest(string FullName, string Email, string Password, string Role);

public record UpdateRoleRequest(string Role);

public record DashboardDto(
    string Role,
    string FullName,
    int CourseCount,
    int EnrollmentCount,
    int AssignmentCount,
    int PendingSubmissionCount,
    int AnnouncementCount,
    double AverageProgress,
    IReadOnlyList<CourseDto> RecentCourses,
    IReadOnlyList<AnnouncementDto> Announcements);

public record MessageResponse(string Message);
