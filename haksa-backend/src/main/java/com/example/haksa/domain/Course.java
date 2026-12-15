package com.example.haksa.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "course")
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "course_seq")
    @SequenceGenerator(name = "course_seq", sequenceName = "COURSE_SEQ", allocationSize = 1)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String code;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 50)
    private String professor;

    @Column(nullable = false)
    private int credits;

    @Column(nullable = false)
    private int capacity;

    @Column(name = "lecture_time", length = 50)
    private String time;

    protected Course() {
    }

    public Course(String code, String name, String professor, int credits, int capacity, String time) {
        update(code, name, professor, credits, capacity, time);
    }

    public void update(String code, String name, String professor, int credits, int capacity, String time) {
        this.code = code;
        this.name = name;
        this.professor = professor;
        this.credits = credits;
        this.capacity = capacity;
        this.time = time;
    }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public String getName() { return name; }
    public String getProfessor() { return professor; }
    public int getCredits() { return credits; }
    public int getCapacity() { return capacity; }
    public String getTime() { return time; }
}
