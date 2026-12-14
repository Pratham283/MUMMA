const reelsTrack = document.querySelector("#reels-track");
const previousReelsButton = document.querySelector("#reels-previous");
const nextReelsButton = document.querySelector("#reels-next");
const reelsHint = document.querySelector("#reels-hint");

function getVisibleCapacity() {
    if (window.matchMedia("(max-width: 400px)").matches) {
        return 2;
    }
    if (window.matchMedia("(max-width: 640px)").matches) {
        return 3;
    }
    if (window.matchMedia("(max-width: 1100px)").matches) {
        return 5;
    }
    return 10;
}

function loadReelVideo(video) {
    if (video.dataset.loaded === "true") {
        return;
    }
    video.dataset.loaded = "true";
    video.preload = "metadata";
    video.src = video.dataset.src;
    video.load();
}

function observeReelVideos() {
    const videos = reelsTrack.querySelectorAll(".reel-card video");
    if (!("IntersectionObserver" in window)) {
        videos.forEach(loadReelVideo);
        return;
    }

    const videoObserver = new IntersectionObserver((entries, currentObserver) => {
        for (const entry of entries) {
            if (entry.isIntersecting) {
                loadReelVideo(entry.target);
                currentObserver.unobserve(entry.target);
            }
        }
    }, { root: reelsTrack, rootMargin: "0px 300px" });

    const sectionObserver = new IntersectionObserver((entries, currentObserver) => {
        if (entries.some((entry) => entry.isIntersecting)) {
            videos.forEach((video) => videoObserver.observe(video));
            currentObserver.disconnect();
        }
    }, { rootMargin: "400px 0px" });
    sectionObserver.observe(reelsTrack);
}

function makeReelCard(reel) {
    const card = document.createElement("article");
    card.className = "reel-card";
    const video = document.createElement("video");
    video.dataset.src = reel.src;
    video.controls = true;
    video.playsInline = true;
    video.preload = "none";
    video.setAttribute("aria-label", reel.title);
    const title = document.createElement("h2");
    title.textContent = reel.title;
    card.append(video, title);
    return card;
}

function updateReelsNavigation() {
    const cardCount = reelsTrack.querySelectorAll(".reel-card").length;
    if (!cardCount) {
        previousReelsButton.hidden = true;
        nextReelsButton.hidden = true;
        reelsHint.hidden = true;
        return;
    }

    const visibleCapacity = getVisibleCapacity();
    const visibleCount = Math.min(cardCount, visibleCapacity);
    const gap = Number.parseFloat(getComputedStyle(reelsTrack).gap) || 0;
    const width = `min(220px, calc((100% - ${(visibleCount - 1) * gap}px) / ${visibleCount}))`;
    reelsTrack.style.setProperty("--reel-card-size", width);
    reelsTrack.classList.toggle("is-all-visible", cardCount <= visibleCapacity);

    updateReelsScrollState();
}

function updateReelsScrollState() {
    const canScroll = reelsTrack.scrollWidth > reelsTrack.clientWidth + 1;
    previousReelsButton.hidden = !canScroll;
    nextReelsButton.hidden = !canScroll;
    reelsHint.hidden = !canScroll;
    previousReelsButton.disabled = reelsTrack.scrollLeft <= 1;
    nextReelsButton.disabled = reelsTrack.scrollLeft + reelsTrack.clientWidth >= reelsTrack.scrollWidth - 1;
}

async function loadReels() {
    try {
        const response = await fetch("/api/content");
        if (!response.ok) {
            throw new Error("School Reels could not be loaded.");
        }
        const content = await response.json();
        if (!Array.isArray(content.reels)) {
            throw new Error("School Reels are not available.");
        }
        if (!content.reels.length) {
            const empty = document.createElement("p");
            empty.className = "gallery-status";
            empty.textContent = "School Reels will appear here soon.";
            reelsTrack.replaceChildren(empty);
            previousReelsButton.hidden = true;
            nextReelsButton.hidden = true;
            reelsHint.hidden = true;
            return;
        }
        reelsTrack.replaceChildren(...content.reels.map(makeReelCard));
        observeReelVideos();
        requestAnimationFrame(updateReelsNavigation);
    } catch (error) {
        console.error(error);
        const status = document.createElement("p");
        status.className = "gallery-status";
        status.textContent = "School Reels are temporarily unavailable. Please try again later.";
        reelsTrack.replaceChildren(status);
        previousReelsButton.hidden = true;
        nextReelsButton.hidden = true;
        reelsHint.hidden = true;
    }
}

previousReelsButton.addEventListener("click", () => {
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    reelsTrack.scrollBy({ left: -reelsTrack.clientWidth, behavior });
});

nextReelsButton.addEventListener("click", () => {
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    reelsTrack.scrollBy({ left: reelsTrack.clientWidth, behavior });
});

reelsTrack.addEventListener("scroll", updateReelsScrollState, { passive: true });
window.addEventListener("resize", updateReelsNavigation);
const reelsResizeObserver = "ResizeObserver" in window ? new ResizeObserver(updateReelsNavigation) : null;
reelsResizeObserver?.observe(reelsTrack);
loadReels();
