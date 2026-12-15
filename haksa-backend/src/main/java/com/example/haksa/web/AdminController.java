package com.example.haksa.web;

import com.example.haksa.config.DataInitializer;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final DataInitializer dataInitializer;

    public AdminController(DataInitializer dataInitializer) {
        this.dataInitializer = dataInitializer;
    }

    /** 모든 데이터를 예시 데이터로 초기화 (개발용) */
    @PostMapping("/reset")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reset() {
        dataInitializer.reset();
    }
}
