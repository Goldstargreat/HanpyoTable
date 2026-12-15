package com.example.haksa.service;

import com.example.haksa.domain.Course;
import com.example.haksa.domain.LectureTime;
import com.example.haksa.exception.BusinessException;
import com.example.haksa.repository.CourseRepository;
import com.example.haksa.repository.EnrollmentRepository;
import com.example.haksa.web.dto.CourseRequest;
import com.example.haksa.web.dto.CourseResponse;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class CourseService {

    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;

    public CourseService(CourseRepository courseRepository, EnrollmentRepository enrollmentRepository) {
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    public List<CourseResponse> findAll() {
        Map<Long, Long> counts = enrollmentRepository.countGroupByCourse().stream()
                .collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
        return courseRepository.findAll(Sort.by("code")).stream()
                .map(c -> CourseResponse.from(c, counts.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    public CourseResponse findOne(Long id) {
        return CourseResponse.from(get(id), enrollmentRepository.countByCourseId(id));
    }

    @Transactional
    public CourseResponse create(CourseRequest req) {
        String code = req.code().trim().toUpperCase();
        if (courseRepository.existsByCode(code)) {
            throw BusinessException.conflict("이미 존재하는 과목코드입니다.");
        }
        checkTime(req.time());
        Course c = new Course(code, req.name().trim(), req.professor().trim(), req.credits(), req.capacity(), req.time().trim());
        return CourseResponse.from(courseRepository.save(c), 0);
    }

    @Transactional
    public CourseResponse update(Long id, CourseRequest req) {
        Course c = get(id);
        String code = req.code().trim().toUpperCase();
        if (courseRepository.existsByCodeAndIdNot(code, id)) {
            throw BusinessException.conflict("이미 존재하는 과목코드입니다.");
        }
        long enrolled = enrollmentRepository.countByCourseId(id);
        if (req.capacity() < enrolled) {
            throw BusinessException.badRequest("현재 수강인원(" + enrolled + "명)보다 정원을 작게 할 수 없습니다.");
        }
        checkTime(req.time());
        c.update(code, req.name().trim(), req.professor().trim(), req.credits(), req.capacity(), req.time().trim());
        return CourseResponse.from(c, enrolled);
    }

    /** 과목 삭제 시 수강·성적 기록도 함께 삭제 */
    @Transactional
    public void delete(Long id) {
        Course c = get(id);
        enrollmentRepository.deleteByCourseId(id);
        courseRepository.delete(c);
    }

    private void checkTime(String time) {
        LectureTime t = LectureTime.parse(time);
        if (t == null || !t.isPeriodAligned()) {
            throw BusinessException.badRequest("강의시간은 교시 단위여야 합니다. (1교시 09:00 시작, 수업 50분·쉬는 시간 10분, 예: 월 09:00-10:50)");
        }
    }

    Course get(Long id) {
        return courseRepository.findById(id).orElseThrow(() -> BusinessException.notFound("과목"));
    }
}
