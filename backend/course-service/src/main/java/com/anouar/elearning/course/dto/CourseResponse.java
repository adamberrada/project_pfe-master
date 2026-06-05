package com.anouar.elearning.course.dto;

import com.anouar.elearning.course.entity.CourseLevel;
import com.anouar.elearning.course.entity.CourseStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class CourseResponse {
    private String id;
    private String title;
    private String description;
    private CategoryResponse category;
    private SubCategoryResponse subCategory;
    private String instructorId;
    private String thumbnailUrl;
    private CourseLevel level;
    private CourseStatus status;
    private BigDecimal price;
    private Integer durationInMinutes;
    private Set<String> tags;
    private List<ChapterResponse> chapters;
    private Double averageRating;
    private Integer ratingCount;
    private List<ReviewResponse> reviews;
    private Boolean favorite;
    private Boolean enrolled;
    private Integer studentsCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
