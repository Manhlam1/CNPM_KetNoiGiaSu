package com.tutorhub.android.ui.screens.tutors

import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.outlined.LocationOn
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.tutorhub.android.data.model.Tutor
import com.tutorhub.android.ui.components.Avatar
import com.tutorhub.android.ui.components.EmptyBox
import com.tutorhub.android.ui.components.ErrorBox
import com.tutorhub.android.ui.components.Pill
import com.tutorhub.android.ui.components.RatingText
import com.tutorhub.android.util.Format

@Composable
fun TutorListScreen(vm: TutorListViewModel, onTutorClick: (Long) -> Unit) {
    val f = vm.filter
    val listState = rememberLazyListState()

    // Cuộn gần cuối danh sách thì tải thêm trang
    val shouldLoadMore by remember {
        derivedStateOf {
            val last = listState.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: 0
            last >= listState.layoutInfo.totalItemsCount - 3
        }
    }
    LaunchedEffect(shouldLoadMore) { if (shouldLoadMore) vm.loadMore() }

    Column(Modifier.fillMaxSize()) {
        OutlinedTextField(
            value = f.q,
            onValueChange = { vm.updateFilter(f.copy(q = it), debounce = true) },
            placeholder = { Text("Tìm theo tên, môn học...") },
            leadingIcon = { Icon(Icons.Filled.Search, null) },
            trailingIcon = {
                if (f.q.isNotEmpty()) IconButton(onClick = { vm.updateFilter(f.copy(q = "")) }) { Icon(Icons.Filled.Clear, "Xóa") }
            },
            singleLine = true,
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
        )

        // Hàng bộ lọc
        Row(
            Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            val meta = vm.meta
            FilterDropdown(
                label = meta?.subjects?.firstOrNull { it.id == f.subjectId }?.name ?: "Môn học",
                selected = f.subjectId != null,
                options = listOf<Pair<String, Long?>>("Tất cả môn" to null) + (meta?.subjects?.map { it.name to it.id } ?: emptyList()),
                onSelect = { vm.updateFilter(f.copy(subjectId = it)) },
            )
            FilterDropdown(
                label = f.city ?: "Thành phố",
                selected = f.city != null,
                options = listOf<Pair<String, String?>>("Tất cả" to null) + (meta?.cities?.map { it.name to it.name } ?: emptyList()),
                onSelect = { vm.updateFilter(f.copy(city = it)) },
            )
            FilterDropdown(
                label = f.level ?: "Cấp học",
                selected = f.level != null,
                options = listOf<Pair<String, String?>>("Tất cả" to null) + (meta?.levels?.map { it to it } ?: emptyList()),
                onSelect = { vm.updateFilter(f.copy(level = it)) },
            )
            FilterDropdown(
                label = when (f.mode) { "ONLINE" -> "Trực tuyến"; "OFFLINE" -> "Tại nhà"; else -> "Hình thức" },
                selected = f.mode != null,
                options = listOf<Pair<String, String?>>("Tất cả" to null, "Trực tuyến" to "ONLINE", "Tại nhà" to "OFFLINE"),
                onSelect = { vm.updateFilter(f.copy(mode = it)) },
            )
            FilterDropdown(
                label = f.maxPrice?.let { "≤ ${Format.money(it)}" } ?: "Học phí",
                selected = f.maxPrice != null,
                options = listOf<Pair<String, Long?>>("Mọi mức" to null, "≤ 150.000đ" to 150_000, "≤ 200.000đ" to 200_000, "≤ 300.000đ" to 300_000, "≤ 500.000đ" to 500_000),
                onSelect = { vm.updateFilter(f.copy(maxPrice = it)) },
            )
            FilterDropdown(
                label = when (f.sort) { "price_asc" -> "Giá tăng dần"; "price_desc" -> "Giá giảm dần"; "newest" -> "Mới nhất"; else -> "Đánh giá cao" },
                selected = false,
                options = listOf<Pair<String, String?>>("Đánh giá cao" to "rating", "Giá tăng dần" to "price_asc", "Giá giảm dần" to "price_desc", "Mới nhất" to "newest"),
                onSelect = { vm.updateFilter(f.copy(sort = it ?: "rating")) },
            )
        }

        Text(
            "${vm.total} gia sư",
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.outline,
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 6.dp),
        )

        val err = vm.error
        when {
            err != null && vm.tutors.isEmpty() -> ErrorBox(err, onRetry = { vm.reload() })
            !vm.loading && vm.tutors.isEmpty() -> EmptyBox("Không tìm thấy gia sư phù hợp. Thử bỏ bớt bộ lọc.")
            else -> LazyColumn(
                state = listState,
                contentPadding = PaddingValues(16.dp, 0.dp, 16.dp, 16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                items(vm.tutors, key = { it.id }) { tutor ->
                    TutorCard(tutor, vm.avatar(tutor.avatarUrl)) { onTutorClick(tutor.id) }
                }
                if (vm.loading) {
                    item { Box(Modifier.fillMaxWidth().padding(16.dp), contentAlignment = Alignment.Center) { CircularProgressIndicator() } }
                }
            }
        }
    }
}

@Composable
private fun <T> FilterDropdown(label: String, selected: Boolean, options: List<Pair<String, T?>>, onSelect: (T?) -> Unit) {
    var expanded by remember { mutableStateOf(false) }
    Box {
        FilterChip(
            selected = selected,
            onClick = { expanded = true },
            label = { Text(label, maxLines = 1) },
            trailingIcon = { Icon(Icons.Filled.ArrowDropDown, null) },
        )
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            options.forEach { (text, value) ->
                DropdownMenuItem(text = { Text(text) }, onClick = { onSelect(value); expanded = false })
            }
        }
    }
}

@Composable
fun TutorCard(tutor: Tutor, avatarUrl: String?, onClick: () -> Unit) {
    ElevatedCard(Modifier.fillMaxWidth().clickable(onClick = onClick)) {
        Row(Modifier.padding(14.dp)) {
            Avatar(tutor.fullName, avatarUrl, 56.dp)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(tutor.fullName, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                tutor.headline?.let {
                    Text(it, style = MaterialTheme.typography.bodySmall, maxLines = 2, overflow = TextOverflow.Ellipsis, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Spacer(Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    tutor.subjects.take(3).forEach { Pill(it.name) }
                }
                Spacer(Modifier.height(6.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    RatingText(tutor.ratingAvg, tutor.ratingCount)
                    Spacer(Modifier.width(10.dp))
                    Icon(Icons.Outlined.LocationOn, null, Modifier.size(14.dp), tint = MaterialTheme.colorScheme.outline)
                    Text(
                        listOfNotNull(tutor.area, tutor.city).joinToString(", "),
                        style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.outline,
                        maxLines = 1, overflow = TextOverflow.Ellipsis,
                    )
                }
                Spacer(Modifier.height(4.dp))
                Text(
                    "${Format.money(tutor.hourlyRate)}/giờ",
                    color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold,
                )
            }
        }
    }
}
