from django.db import models


class Project(models.Model):
    number = models.PositiveSmallIntegerField(unique=True)
    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=80)
    category = models.CharField(max_length=40)
    tagline = models.CharField(max_length=120)
    description = models.TextField()
    icon = models.CharField(max_length=8, default="⬡")
    grad_start = models.CharField(max_length=7, default="#22D3EE")
    grad_end = models.CharField(max_length=7, default="#8B5CF6")
    world_key = models.CharField(max_length=40, blank=True)
    featured = models.BooleanField(default=False)
    video_url = models.CharField(max_length=300, blank=True, help_text="Explanation video: /static/app/video/lotus.mp4 or a YouTube embed link")
    slides = models.JSONField(default=list, blank=True)  # [{"title": "...", "points": ["..."]}]

    class Meta:
        ordering = ["number"]

    def __str__(self):
        return f"{self.number:02d} {self.name}"

    @property
    def video_is_file(self):
        return self.video_url.lower().split("?")[0].endswith((".mp4", ".webm", ".ogg"))

class Feedback(models.Model):
    rating = models.PositiveSmallIntegerField()
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.rating}/5 stars - {self.created_at:%d %b %Y}"