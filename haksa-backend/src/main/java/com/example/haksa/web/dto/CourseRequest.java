package com.example.haksa.web.dto;

import com.example.haksa.domain.LectureTime;
import jakarta.validation.constraints.*;

public record CourseRequest(
        @NotBlank(message = "과목코드를 입력하세요.")
        @Size(max = 20, message = "과목코드는 20자 이하로 입력하세요.")
        String code,

        @NotBlank(message = "과목명을 입력하세요.")
        String name,

        @NotBlank(message = "담당교수를 입력하세요.")
        String professor,

        @Min(value = 1, message = "학점은 1~4 사이여야 합니다.")
        @Max(value = 4, message = "학점은 1~4 사이여야 합니다.")
        int credits,

        @Min(value = 1, message = "정원은 1명 이상이어야 합니다.")
        int capacity,

        @NotBlank(message = "강의시간을 입력하세요.")
        @Pattern(regexp = LectureTime.REGEX, message = "강의시간은 '월수 10:30-11:45' 형식으로 입력하세요.")
        String time
) {
}
