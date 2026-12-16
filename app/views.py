from django.shortcuts import render

# Create your views here.
from django.shortcuts import get_object_or_404, render

from .models import Project

THRESHOLD = 0.3  # loudness (0-1) that counts as "speaking" in the demo; higher = needs a louder voice


def home(request):
    projects = Project.objects.all()
    return render(request, "app/home.html", {
        "projects": projects,
        "featured": projects.filter(featured=True).first(),
        "cats": [p.category for p in projects],  # lets the home page hide the "coming soon" tile for senses that now have a project
    })


def project_list(request):
    return render(request, "app/project_list.html", {"projects": Project.objects.all()})


def project_detail(request, slug):
    p = get_object_or_404(Project, slug=slug)
    data = {"name": p.name, "world": p.world_key, "slides": p.slides, "threshold": THRESHOLD}
    return render(request, "app/project_detail.html", {
        "project": p,
        "data": data,
        "prev": Project.objects.filter(number__lt=p.number).last(),
        "next": Project.objects.filter(number__gt=p.number).first(),
    })