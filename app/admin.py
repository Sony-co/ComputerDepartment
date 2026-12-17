
from django.contrib import admin
from .models import Project, Feedback


admin.site.register(Project)


@admin.register(Feedback)
class FeedbackAdmin(admin.ModelAdmin):
    list_display = ("rating", "comment", "created_at")
    list_filter = ("rating", "created_at")
    search_fields = ("comment",)
    readonly_fields = ("created_at",)