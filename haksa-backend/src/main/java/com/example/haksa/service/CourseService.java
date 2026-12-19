package com.example.haksa.service;

import com.example.haksa.domain.Course;
import com.example.haksa.domain.LectureTime;
import com.example.haksa.exception.BusinessException;
import com.example.haksa.repository.ApprovalRequestRepository;
import com.example.haksa.repository.CourseRepository;
import com.example.haksa.repository.EnrollmentRepository;
import com.example.haksa.web.dto.CourseRequest;
import com.example.haksa.web.dto.CourseResponse;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** 과목 조회 / 개설 / 수정 / 삭제 */
@Service
@Transactional(readOnly = true)
public class CourseService {

    private static final String DUPLICATE_CODE_MESSAGE = "이미 존재하는 과목코드입니다.";
    private static final String INVALID_TIME_MESSAGE =
            "강의시간은 교시 단위여야 합니다. (1교시 09:00 시작, 수업 50분·쉬는 시간 10분, 예: 월 09:00-10:50)";

    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final ApprovalRequestRepository approvalRequestRepository;

    public CourseService(CourseRepository courseRepository, EnrollmentRepository enrollmentRepository,
                         ApprovalRequestRepository approvalRequestRepository) {
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.approvalRequestRepository = approvalRequestRepository;
    }

    /** 모든 과목을 과목코드 순으로, 과목별 수강인원과 함께 돌려준다. */
    public List<CourseResponse> findAll() {
        Map<Long, Long> enrolledCounts = countEnrollmentsByCourse();
        return courseRepository.findAll(Sort.by("code")).stream()
                .map(course -> CourseResponse.from(course, enrolledCounts.getOrDefault(course.getId(), 0L)))
                .toList();
    }

    public CourseResponse findOne(Long id) {
        return CourseResponse.from(get(id), enrollmentRepository.countByCourseId(id));
    }

    @Transactional
    public CourseResponse create(CourseRequest request) {
        String code = normalizeCode(request.code());
        if (courseRepository.existsByCode(code)) {
            throw BusinessException.conflict(DUPLICATE_CODE_MESSAGE);
        }
        checkTime(request.time());

        Course course = new Course(code, request.name().trim(), request.professor().trim(),
                request.credits(), request.capacity(), request.time().trim());
        return CourseResponse.from(courseRepository.save(course), 0);
    }

    @Transactional
    public CourseResponse update(Long id, CourseRequest request) {
        Course course = get(id);
        String code = normalizeCode(request.code());
        if (courseRepository.existsByCodeAndIdNot(code, id)) {
            throw BusinessException.conflict(DUPLICATE_CODE_MESSAGE);
        }

        // 이미 신청한 학생 수보다 정원을 줄일 수 없다.
        long enrolledCount = enrollmentRepository.countByCourseId(id);
        if (request.capacity() < enrolledCount) {
            throw BusinessException.badRequest("현재 수강인원(" + enrolledCount + "명)보다 정원을 작게 할 수 없습니다.");
        }
        checkTime(request.time());

        course.update(code, request.name().trim(), request.professor().trim(),
                request.credits(), request.capacity(), request.time().trim());
        return CourseResponse.from(course, enrolledCount);
    }

    /** 과목을 삭제하면 그 과목의 수강·성적 기록과 승인 요청도 함께 삭제한다. */
    @Transactional
    public void delete(Long id) {
        Course course = get(id);
        enrollmentRepository.deleteByCourseId(id);
        approvalRequestRepository.deleteByCourseId(id);
        courseRepository.delete(course);
    }

    /** id 로 과목을 찾는다. 없으면 404 */
    Course get(Long id) {
        return courseRepository.findById(id)
                .orElseThrow(() -> BusinessException.notFound("과목"));
    }

    /** 과목코드는 앞뒤 공백을 지우고 대문자로 저장한다. (cse101 → CSE101) */
    private String normalizeCode(String code) {
        return code.trim().toUpperCase();
    }

    /** 강의시간이 교시 규칙에 맞는지 검사한다. */
    private void checkTime(String time) {
        LectureTime lectureTime = LectureTime.parse(time);
        if (lectureTime == null || !lectureTime.isPeriodAligned()) {
            throw BusinessException.badRequest(INVALID_TIME_MESSAGE);
        }
    }

    /** 과목 id → 수강인원 */
    private Map<Long, Long> countEnrollmentsByCourse() {
        Map<Long, Long> counts = new HashMap<>();
        // 각 줄은 [과목 id, 수강인원]
        for (Object[] row : enrollmentRepository.countGroupByCourse()) {
            Long courseId = (Long) row[0];
            Long count = (Long) row[1];
            counts.put(courseId, count);
        }
        return counts;
    }
}
