# Giữ các lớp model cho kotlinx.serialization
-keepattributes *Annotation*, InnerClasses
-keep,includedescriptorclasses class com.tutorhub.android.data.model.**$$serializer { *; }
-keepclassmembers class com.tutorhub.android.data.model.** { *** Companion; }
