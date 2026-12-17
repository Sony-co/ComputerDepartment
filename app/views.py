from django.shortcuts import render, get_object_or_404, redirect

from .models import Project, Feedback

THRESHOLD = 0.3


def home(request):
    projects = Project.objects.all()
    return render(request, "app/home.html", {
        "projects": projects,
        "featured": projects.filter(featured=True).first(),
        "cats": [p.category for p in projects],
    })


def project_list(request):
    return render(request, "app/project_list.html", {
        "projects": Project.objects.all()
    })


def project_detail(request, slug):
    p = get_object_or_404(Project, slug=slug)
    data = {
        "name": p.name,
        "world": p.world_key,
        "slides": p.slides,
        "threshold": THRESHOLD
    }

    return render(request, "app/project_detail.html", {
        "project": p,
        "data": data,
        "prev": Project.objects.filter(number__lt=p.number).last(),
        "next": Project.objects.filter(number__gt=p.number).first(),
    })


def feedback(request):
    success = request.session.pop("feedback_submitted", False)
    error = ""

    if request.method == "POST":
        rating = request.POST.get("rating", "")
        comment = request.POST.get("comment", "").strip()

        if rating not in ["1", "2", "3", "4", "5"]:
            error = "Please select a star rating."

        elif len(comment) > 1000:
            error = "Your comment must be under 1000 characters."

        else:
            Feedback.objects.create(
                rating=int(rating),
                comment=comment
            )

            request.session["feedback_submitted"] = True
            return redirect("feedback")

    return render(request, "app/feedback.html", {
        "success": success,
        "error": error,
    })