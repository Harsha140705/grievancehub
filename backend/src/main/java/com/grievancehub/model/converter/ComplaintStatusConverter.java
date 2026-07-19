package com.grievancehub.model.converter;

import com.grievancehub.model.enums.ComplaintStatus;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class ComplaintStatusConverter implements AttributeConverter<ComplaintStatus, String> {

    @Override
    public String convertToDatabaseColumn(ComplaintStatus attribute) {
        return attribute == null ? null : attribute.toDbValue();
    }

    @Override
    public ComplaintStatus convertToEntityAttribute(String dbData) {
        return dbData == null ? null : ComplaintStatus.fromDbValue(dbData);
    }
}
