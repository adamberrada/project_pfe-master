package com.anouar.elearning.course.entity;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum LessonType {
    VIDEO,
    EXTERNAL_LINK,
    TEXT;

    @JsonCreator
    public static LessonType fromValue(String value) {
        if (value == null) return null;
        if (value.equalsIgnoreCase("PDF")) return EXTERNAL_LINK;
        return valueOf(value.toUpperCase());
    }
}
