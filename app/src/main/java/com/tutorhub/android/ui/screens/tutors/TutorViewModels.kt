package com.tutorhub.android.ui.screens.tutors

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.tutorhub.android.data.model.Booking
import com.tutorhub.android.data.model.Meta
import com.tutorhub.android.data.model.Review
import com.tutorhub.android.data.model.Slot
import com.tutorhub.android.data.model.Tutor
import com.tutorhub.android.data.repository.TutorFilter
import com.tutorhub.android.data.repository.TutorHubRepository
import com.tutorhub.android.ui.UiState
import com.tutorhub.android.ui.toUiState
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Danh sách gia sư: tìm kiếm, lọc, tải thêm trang */
class TutorListViewModel(private val repo: TutorHubRepository) : ViewModel() {

    var filter by mutableStateOf(TutorFilter())
        private set
    var meta by mutableStateOf<Meta?>(null)
        private set
    val tutors = mutableStateListOf<Tutor>()
    var total by mutableStateOf(0)
        private set
    var loading by mutableStateOf(false)
        private set
    var error by mutableStateOf<String?>(null)
        private set
    private var page = 1
    private var totalPages = 1
    private var searchJob: Job? = null

    init {
        viewModelScope.launch { repo.meta().onSuccess { meta = it } }
        reload()
    }

    fun updateFilter(newFilter: TutorFilter, debounce: Boolean = false) {
        filter = newFilter
        reload(debounce)
    }

    fun reload(debounce: Boolean = false) {
        searchJob?.cancel()
        searchJob = viewModelScope.launch {
            if (debounce) delay(400)
            page = 1
            loading = true
            error = null
            repo.searchTutors(filter, 1)
                .onSuccess {
                    tutors.clear()
                    tutors.addAll(it.items)
                    total = it.totalElements
                    totalPages = it.totalPages
                }
                .onFailure { error = it.message }
            loading = false
        }
    }

    fun loadMore() {
        if (loading || page >= totalPages) return
        searchJob = viewModelScope.launch {
            loading = true
            repo.searchTutors(filter, page + 1)
                .onSuccess {
                    page = it.page
                    totalPages = it.totalPages
                    tutors.addAll(it.items.filter { t -> tutors.none { old -> old.id == t.id } })
                }
                .onFailure { error = it.message }
            loading = false
        }
    }

    fun avatar(url: String?) = repo.resolveMediaUrl(url)
}

/** Chi tiết gia sư + lịch trống + đánh giá + đặt lịch */
class TutorDetailViewModel(private val repo: TutorHubRepository, private val tutorId: Long) : ViewModel() {

    var state by mutableStateOf<UiState<Tutor>>(UiState.Loading)
        private set
    var slots by mutableStateOf<List<Slot>>(emptyList())
        private set
    var reviews by mutableStateOf<List<Review>>(emptyList())
        private set
    var busy by mutableStateOf(false)
        private set
    var message by mutableStateOf<String?>(null)

    val isStudent: Boolean get() = repo.session.user.value?.role == com.tutorhub.android.data.model.Role.STUDENT
    val myUserId: Long? get() = repo.session.user.value?.id

    init {
        load()
    }

    fun load() {
        state = UiState.Loading
        viewModelScope.launch {
            state = repo.tutorDetail(tutorId).toUiState()
            repo.tutorSlots(tutorId).onSuccess { slots = it }
            repo.tutorReviews(tutorId).onSuccess { reviews = it.items }
        }
    }

    fun book(slot: Slot, subjectId: Long?, note: String, onBooked: (Booking) -> Unit) {
        if (busy) return
        busy = true
        viewModelScope.launch {
            repo.createBooking(slot.id, subjectId, note)
                .onSuccess {
                    slots = slots.filter { s -> s.id != slot.id }
                    onBooked(it)
                }
                .onFailure { message = it.message }
            busy = false
        }
    }

    fun startChat(userId: Long, onOpen: (Long) -> Unit) {
        if (busy) return
        busy = true
        viewModelScope.launch {
            repo.startConversation(userId).onSuccess { onOpen(it.id) }.onFailure { message = it.message }
            busy = false
        }
    }

    fun avatar(url: String?) = repo.resolveMediaUrl(url)
}
