package com.example.haksa.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "student")
public class Student {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "student_seq")
    @SequenceGenerator(name = "student_seq", sequenceName = "STUDENT_SEQ", allocationSize = 1)
    private Long id;

    @Column(name = "student_no", nullable = false, unique = true, length = 10)
    private String studentNo;

    @Column(nullable = false, length = 50)
    private String name;

    @Column(nullable = false, length = 50)
    private String dept;

    @Column(name = "grade_year", nullable = false)
    private int year;

    @Column(nullable = false, length = 10)
    private String status;

    @Column(nullable = false, length = 100)
    private String email;

    protected Student() {
    }

    public Student(String studentNo, String name, String dept, int year, String status, String email) {
        update(studentNo, name, dept, year, status, email);
    }

    public void update(String studentNo, String name, String dept, int year, String status, String email) {
        this.studentNo = studentNo;
        this.name = name;
        this.dept = dept;
        this.year = year;
        this.status = status;
        this.email = email;
    }

    public boolean isActive() {
        return "재학".equals(status);
    }

    public Long getId() { return id; }
    public String getStudentNo() { return studentNo; }
    public String getName() { return name; }
    public String getDept() { return dept; }
    public int getYear() { return year; }
    public String getStatus() { return status; }
    public String getEmail() { return email; }
}
