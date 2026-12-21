package com.eventora.event;

import com.eventora.common.BusinessException;
import com.eventora.common.ResourceNotFoundException;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EventTaxonomyService {

    private final EventCategoryRepository categoryRepository;
    private final EventTypeRepository eventTypeRepository;

    public EventTaxonomyService(
            EventCategoryRepository categoryRepository,
            EventTypeRepository eventTypeRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.eventTypeRepository = eventTypeRepository;
    }

    @Transactional(readOnly = true)
    public List<EventCategoryDto> listActiveCategories() {
        return categoryRepository.findAllByActiveTrueOrderByNameAsc()
                .stream()
                .map(this::toCategoryDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EventCategoryDto> listAllCategories() {
        return categoryRepository.findAll()
                .stream()
                .map(this::toCategoryDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EventTypeDto> listActiveEventTypes() {
        return eventTypeRepository.findAllByActiveTrueOrderBySortOrderAsc()
                .stream()
                .map(et -> new EventTypeDto(et.getId(), et.getCode(), et.getName(), et.getSortOrder(), et.isActive()))
                .toList();
    }

    @Transactional
    public EventCategoryDto createCategory(SaveCategoryRequest request) {
        String code = request.code().trim().toUpperCase().replaceAll("[^A-Z0-9_]", "_");
        if (categoryRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw new BusinessException("Category code already exists", HttpStatus.CONFLICT);
        }
        EventCategory category = new EventCategory(
                UUID.randomUUID(),
                code,
                request.name().trim(),
                request.description() == null ? null : request.description().trim(),
                request.active()
        );
        return toCategoryDto(categoryRepository.save(category));
    }

    @Transactional
    public EventCategoryDto updateCategory(UUID id, SaveCategoryRequest request) {
        EventCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
        category.setCode(request.code().trim().toUpperCase().replaceAll("[^A-Z0-9_]", "_"));
        category.setName(request.name().trim());
        category.setDescription(request.description() == null ? null : request.description().trim());
        category.setActive(request.active());
        return toCategoryDto(categoryRepository.save(category));
    }

    private EventCategoryDto toCategoryDto(EventCategory cat) {
        return new EventCategoryDto(cat.getId(), cat.getCode(), cat.getName(), cat.getDescription(), cat.isActive());
    }
}
