const reelsTrack = document.querySelector("#reels-track");
const previousReelsButton = document.querySelector("#reels-previous");
const nextReelsButton = document.querySelector("#reels-next");
const reelsHint = document.querySelector("#reels-hint");

function makeReelCard(reel, index) {
    const card = document.createElement("article");
    card.className = "reel-card";
    const video = document.createElement("video");
    video.src = reel.src;
    video.controls = true;
    video.playsInline = true;
    video.preload = index < 10 ? "metadata" : "none";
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

    const visibleCapacity = window.matchMedia("(max-width: 400px)").matches
        ? 2
        : window.matchMedia("(max-width: 640px)").matches
            ? 3
            : window.matchMedia("(max-width: 1100px)").matches
                ? 5
                : 10;
    const visibleCount = Math.min(cardCount, visibleCapacity);
    const gap = Number.parseFloat(getComputedStyle(reelsTrack).gap) || 0;
    const width = `min(220px, calc((100% - ${(visibleCount - 1) * gap}px) / ${visibleCount}))`;
    reelsTrack.style.setProperty("--reel-card-size", width);
    reelsTrack.classList.toggle("is-all-visible", cardCount <= visibleCapacity);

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
    reelsTrack.scrollBy({ left: -reelsTrack.clientWidth, behavior: "smooth" });
});

nextReelsButton.addEventListener("click", () => {
    reelsTrack.scrollBy({ left: reelsTrack.clientWidth, behavior: "smooth" });
});

reelsTrack.addEventListener("scroll", updateReelsNavigation, { passive: true });
window.addEventListener("resize", updateReelsNavigation);
loadReels();
