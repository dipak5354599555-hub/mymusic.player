"use strict";

/* =========================================
   MUSIC PLAYER
========================================= */

const audio = document.getElementById("audioPlayer");
const fileInput = document.getElementById("fileInput");

const playBtn = document.getElementById("playBtn");
const previousBtn = document.getElementById("previousBtn");
const nextBtn = document.getElementById("nextBtn");

const shuffleBtn = document.getElementById("shuffleBtn");
const repeatBtn = document.getElementById("repeatBtn");

const progressBar = document.getElementById("progressBar");
const volumeBar = document.getElementById("volumeBar");
const muteBtn = document.getElementById("muteBtn");

const currentTitle = document.getElementById("currentTitle");
const currentArtist = document.getElementById("currentArtist");
const currentCover = document.getElementById("currentCover");

const currentTime = document.getElementById("currentTime");
const duration = document.getElementById("duration");

const likeCurrentBtn = document.getElementById("likeCurrentBtn");

const songGrid = document.getElementById("songGrid");
const libraryList = document.getElementById("libraryList");
const favoritesList = document.getElementById("favoritesList");

const emptyState = document.getElementById("emptyState");
const favoriteEmptyState = document.getElementById("favoriteEmptyState");

const searchInput = document.getElementById("searchInput");

const toast = document.getElementById("toast");

const vinyl = document.querySelector(".vinyl");


/* =========================================
   STATE
========================================= */

let songs = [];
let currentIndex = -1;

let isShuffle = false;
let repeatMode = 0;
// 0 = off
// 1 = repeat all
// 2 = repeat one

let isMuted = false;
let previousVolume = 1;

let deferredInstallPrompt = null;


/* =========================================
   HELPERS
========================================= */

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2200);
}


function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) {
        return "0:00";
    }

    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${minutes}:${String(secs).padStart(2, "0")}`;
}


function escapeHTML(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}


function getFileName(fileName) {
    return fileName.replace(/\.[^/.]+$/, "");
}


function getArtistFromFileName(fileName) {
    const name = getFileName(fileName);

    if (name.includes(" - ")) {
        return name.split(" - ")[0].trim();
    }

    return "Local Music";
}


/* =========================================
   FILE INPUT
========================================= */

function openFilePicker() {
    if (!fileInput) {
        showToast("File picker unavailable");
        return;
    }

    fileInput.value = "";

    try {
        fileInput.click();
    } catch (error) {
        console.error("File picker error:", error);
        showToast("Please tap Add Songs again.");
    }
}


document
    .getElementById("uploadHeroBtn")
    .addEventListener("click", openFilePicker);

document
    .getElementById("uploadEmptyBtn")
    .addEventListener("click", openFilePicker);

document
    .getElementById("libraryUploadBtn")
    .addEventListener("click", openFilePicker);


fileInput.addEventListener("change", (event) => {

    const files = Array.from(event.target.files || []);

    if (!files.length) {
        return;
    }

    addSongs(files);

    fileInput.value = "";
});


/* =========================================
   ADD SONGS
========================================= */

function addSongs(files) {

    const audioFiles = files.filter(file =>
        file.type.startsWith("audio/")
    );

    if (!audioFiles.length) {
        showToast("Please select audio files.");
        return;
    }

    let addedCount = 0;

    audioFiles.forEach(file => {

        const alreadyExists = songs.some(song =>
            song.name === file.name &&
            song.size === file.size
        );

        if (alreadyExists) {
            return;
        }

        const song = {
            id: crypto.randomUUID
                ? crypto.randomUUID()
                : `${Date.now()}-${Math.random()}`,

            name: file.name,

            title: getFileName(file.name),

            artist: getArtistFromFileName(file.name),

            size: file.size,

            type: file.type,

            file: file,

            url: URL.createObjectURL(file),

            favorite: false
        };

        songs.push(song);

        addedCount++;
    });


    if (addedCount === 0) {
        showToast("These songs are already added.");
        return;
    }


    renderAll();

    showToast(
        `${addedCount} song${addedCount > 1 ? "s" : ""} added`
    );

    if (currentIndex === -1 && songs.length > 0) {
        loadSong(0, false);
    }
}


/* =========================================
   LOAD SONG
========================================= */

function loadSong(index, autoPlay = true) {

    if (!songs.length) {
        return;
    }

    if (index < 0) {
        index = songs.length - 1;
    }

    if (index >= songs.length) {
        index = 0;
    }

    currentIndex = index;

    const song = songs[currentIndex];

    audio.src = song.url;

    currentTitle.textContent = song.title;
    currentArtist.textContent = song.artist;

    currentCover.innerHTML = `<span>♫</span>`;

    audio.load();

    updateLikeButton();
    updateActiveSong();

    progressBar.value = 0;
    currentTime.textContent = "0:00";
    duration.textContent = "0:00";

    if (autoPlay) {
        playSong();
    }
}


/* =========================================
   PLAY
========================================= */

async function playSong() {

    if (currentIndex === -1 && songs.length) {
        loadSong(0, false);
    }

    if (!audio.src) {
        showToast("Add a song first.");
        return;
    }

    try {

        await audio.play();

        updatePlayButton(true);

        vinyl.classList.add("playing");

    } catch (error) {

        console.error(error);

        showToast(
            "Tap Play again to start the song."
        );
    }
}


/* =========================================
   PAUSE
========================================= */

function pauseSong() {

    audio.pause();

    updatePlayButton(false);

    vinyl.classList.remove("playing");
}


/* =========================================
   PLAY / PAUSE BUTTON
========================================= */

playBtn.addEventListener("click", () => {

    if (audio.paused) {
        playSong();
    } else {
        pauseSong();
    }

});


/* =========================================
   PLAY BUTTON UI
========================================= */

function updatePlayButton(playing) {

    playBtn.textContent = playing ? "❚❚" : "▶";

    playBtn.setAttribute(
        "aria-label",
        playing ? "Pause" : "Play"
    );

}


/* =========================================
   PREVIOUS
========================================= */

previousBtn.addEventListener("click", () => {

    if (!songs.length) {
        return;
    }

    if (audio.currentTime > 3) {

        audio.currentTime = 0;

        return;
    }

    loadSong(currentIndex - 1, true);

});


/* =========================================
   NEXT
========================================= */

nextBtn.addEventListener("click", () => {

    if (!songs.length) {
        return;
    }

    playNext();
});


function playNext() {

    if (!songs.length) {
        return;
    }

    let nextIndex;

    if (isShuffle && songs.length > 1) {

        do {
            nextIndex = Math.floor(
                Math.random() * songs.length
            );
        } while (nextIndex === currentIndex);

    } else {

        nextIndex = currentIndex + 1;

        if (nextIndex >= songs.length) {
            nextIndex = 0;
        }
    }

    loadSong(nextIndex, true);
}


/* =========================================
   AUDIO ENDED
========================================= */

audio.addEventListener("ended", () => {

    if (repeatMode === 2) {

        audio.currentTime = 0;
        playSong();

        return;
    }

    if (
        repeatMode === 1 ||
        currentIndex < songs.length - 1 ||
        isShuffle
    ) {

        playNext();

        return;
    }

    pauseSong();

    audio.currentTime = 0;

    progressBar.value = 0;

    currentTime.textContent = "0:00";
});


/* =========================================
   SHUFFLE
========================================= */

shuffleBtn.addEventListener("click", () => {

    isShuffle = !isShuffle;

    shuffleBtn.classList.toggle(
        "active",
        isShuffle
    );

    showToast(
        isShuffle
            ? "Shuffle ON"
            : "Shuffle OFF"
    );
});


document
    .getElementById("shuffleHeroBtn")
    .addEventListener("click", () => {

        if (!songs.length) {
            showToast("Add some songs first.");
            return;
        }

        isShuffle = true;

        shuffleBtn.classList.add("active");

        let randomIndex =
            Math.floor(Math.random() * songs.length);

        if (
            songs.length > 1 &&
            randomIndex === currentIndex
        ) {
            randomIndex =
                (randomIndex + 1) % songs.length;
        }

        loadSong(randomIndex, true);
    });


/* =========================================
   REPEAT
========================================= */

repeatBtn.addEventListener("click", () => {

    repeatMode++;

    if (repeatMode > 2) {
        repeatMode = 0;
    }

    if (repeatMode === 0) {

        repeatBtn.classList.remove("active");

        repeatBtn.textContent = "↻";

        showToast("Repeat OFF");

    } else if (repeatMode === 1) {

        repeatBtn.classList.add("active");

        repeatBtn.textContent = "↻";

        showToast("Repeat ALL");

    } else {

        repeatBtn.classList.add("active");

        repeatBtn.textContent = "🔂";

        showToast("Repeat ONE");
    }
});


/* =========================================
   PROGRESS
========================================= */

audio.addEventListener("loadedmetadata", () => {

    duration.textContent =
        formatTime(audio.duration);

    progressBar.max =
        audio.duration || 100;
});


audio.addEventListener("timeupdate", () => {

    if (!Number.isFinite(audio.duration)) {
        return;
    }

    progressBar.value =
        audio.currentTime;

    currentTime.textContent =
        formatTime(audio.currentTime);
});


progressBar.addEventListener("input", () => {

    if (!Number.isFinite(audio.duration)) {
        return;
    }

    audio.currentTime =
        Number(progressBar.value);
});


/* =========================================
   VOLUME
========================================= */

audio.volume = 1;

volumeBar.addEventListener("input", () => {

    const volume =
        Number(volumeBar.value);

    audio.volume = volume;

    if (volume > 0) {
        isMuted = false;
    }

    updateMuteIcon();
});


muteBtn.addEventListener("click", () => {

    if (isMuted || audio.volume === 0) {

        audio.volume =
            previousVolume > 0
                ? previousVolume
                : 1;

        volumeBar.value =
            audio.volume;

        isMuted = false;

    } else {

        previousVolume =
            audio.volume;

        audio.volume = 0;

        volumeBar.value = 0;

        isMuted = true;
    }

    updateMuteIcon();
});


function updateMuteIcon() {

    if (audio.volume === 0) {

        muteBtn.textContent = "🔇";

    } else if (audio.volume < 0.5) {

        muteBtn.textContent = "🔉";

    } else {

        muteBtn.textContent = "🔊";
    }
}


/* =========================================
   FAVORITES
========================================= */

likeCurrentBtn.addEventListener("click", () => {

    if (currentIndex === -1) {
        return;
    }

    songs[currentIndex].favorite =
        !songs[currentIndex].favorite;

    updateLikeButton();

    renderAll();

    showToast(
        songs[currentIndex].favorite
            ? "Added to Favorites ♥"
            : "Removed from Favorites"
    );
});


function updateLikeButton() {

    if (currentIndex === -1) {

        likeCurrentBtn.textContent = "♡";

        likeCurrentBtn.classList.remove("liked");

        return;
    }

    const liked =
        songs[currentIndex].favorite;

    likeCurrentBtn.textContent =
        liked ? "♥" : "♡";

    likeCurrentBtn.classList.toggle(
        "liked",
        liked
    );
}


/* =========================================
   SONG CARD
========================================= */

function createSongCard(song, index) {

    const card = document.createElement("article");

    card.className = "song-card";

    if (index === currentIndex) {
        card.classList.add("current-song");
    }

    card.innerHTML = `
        <div class="song-cover">
            <span>♫</span>
        </div>

        <div class="song-title">
            ${escapeHTML(song.title)}
        </div>

        <div class="song-artist">
            ${escapeHTML(song.artist)}
        </div>

        <div class="card-actions">

            <button
                class="card-play"
                data-action="play"
                title="Play"
            >
                ▶
            </button>

            <button
                class="card-like"
                data-action="like"
                title="Favorite"
            >
                ${song.favorite ? "♥" : "♡"}
            </button>

        </div>
    `;


    card.addEventListener("click", (event) => {

        const action =
            event.target.closest("button")?.dataset.action;

        if (action === "play") {

            loadSong(index, true);

            return;
        }

        if (action === "like") {

            song.favorite =
                !song.favorite;

            renderAll();

            if (index === currentIndex) {
                updateLikeButton();
            }

            showToast(
                song.favorite
                    ? "Added to Favorites ♥"
                    : "Removed from Favorites"
            );

            return;
        }

        loadSong(index, true);
    });


    return card;
}


/* =========================================
   LIBRARY ROW
========================================= */

function createLibraryRow(song, index) {

    const row = document.createElement("div");

    row.className = "library-row";

    row.innerHTML = `

        <div class="library-number">
            ${index + 1}
        </div>

        <div class="library-cover">
            <span>♫</span>
        </div>

        <div class="library-name">
            ${escapeHTML(song.title)}
        </div>

        <div class="library-artist">
            ${escapeHTML(song.artist)}
        </div>

        <div class="library-actions">

            <button
                class="small-action"
                data-action="play"
                title="Play"
            >
                ▶
            </button>

            <button
                class="small-action"
                data-action="favorite"
                title="Favorite"
            >
                ${song.favorite ? "♥" : "♡"}
            </button>

            <button
                class="small-action"
                data-action="remove"
                title="Remove"
            >
                ×
            </button>

        </div>
    `;


    row.addEventListener("click", (event) => {

        const action =
            event.target.closest("button")?.dataset.action;

        if (action === "play") {

            loadSong(index, true);

            return;
        }

        if (action === "favorite") {

            song.favorite =
                !song.favorite;

            renderAll();

            if (index === currentIndex) {
                updateLikeButton();
            }

            return;
        }

        if (action === "remove") {

            removeSong(index);

            return;
        }

        loadSong(index, true);
    });


    return row;
}


/* =========================================
   REMOVE SONG
========================================= */

function removeSong(index) {

    if (index < 0 || index >= songs.length) {
        return;
    }

    const removed =
        songs[index];

    const wasCurrent =
        index === currentIndex;

    URL.revokeObjectURL(
        removed.url
    );

    songs.splice(index, 1);


    if (!songs.length) {

        audio.pause();

        audio.removeAttribute("src");

        audio.load();

        currentIndex = -1;

        currentTitle.textContent =
            "No song selected";

        currentArtist.textContent =
            "Add music to start playing";

        currentCover.innerHTML =
            "<span>♫</span>";

        updatePlayButton(false);

        vinyl.classList.remove("playing");

    } else if (wasCurrent) {

        const newIndex =
            Math.min(index, songs.length - 1);

        loadSong(newIndex, false);

    } else if (index < currentIndex) {

        currentIndex--;
    }


    renderAll();

    showToast(
        `"${removed.title}" removed`
    );
}


/* =========================================
   RENDER ALL
========================================= */

function renderAll() {

    renderHome();

    renderLibrary();

    renderFavorites();

    updateActiveSong();

    updateLikeButton();
}


/* =========================================
   HOME
========================================= */

function renderHome() {

    const query =
        searchInput.value
            .trim()
            .toLowerCase();


    const filtered =
        songs.filter(song =>
            song.title.toLowerCase().includes(query) ||
            song.artist.toLowerCase().includes(query)
        );


    songGrid.innerHTML = "";

    filtered.forEach((song) => {

        const realIndex =
            songs.indexOf(song);

        songGrid.appendChild(
            createSongCard(
                song,
                realIndex
            )
        );
    });


    emptyState.style.display =
        songs.length
            ? "none"
            : "block";


    if (
        songs.length &&
        !filtered.length
    ) {

        emptyState.style.display =
            "block";

        emptyState.querySelector("h3")
            .textContent =
            "No songs found";

        emptyState.querySelector("p")
            .textContent =
            "Try another song or artist name.";

    } else if (!songs.length) {

        emptyState.querySelector("h3")
            .textContent =
            "No songs yet";

        emptyState.querySelector("p")
            .textContent =
            "Add MP3, WAV, OGG or other supported audio files from your phone or computer.";
    }
}


/* =========================================
   LIBRARY
========================================= */

function renderLibrary() {

    libraryList.innerHTML = "";

    songs.forEach((song, index) => {

        libraryList.appendChild(
            createLibraryRow(
                song,
                index
            )
        );
    });
}


/* =========================================
   FAVORITES
========================================= */

function renderFavorites() {

    favoritesList.innerHTML = "";

    const favorites =
        songs.filter(song =>
            song.favorite
        );


    favorites.forEach(song => {

        const index =
            songs.indexOf(song);

        favoritesList.appendChild(
            createLibraryRow(
                song,
                index
            )
        );
    });


    favoriteEmptyState.style.display =
        favorites.length
            ? "none"
            : "block";
}


/* =========================================
   ACTIVE SONG
========================================= */

function updateActiveSong() {

    document
        .querySelectorAll(".song-card")
        .forEach(card =>
            card.classList.remove(
                "current-song"
            )
        );

}


/* =========================================
   SEARCH
========================================= */

searchInput.addEventListener(
    "input",
    renderHome
);


/* =========================================
   NAVIGATION
========================================= */

const navItems =
    document.querySelectorAll(".nav-item");

const sections = {

    home:
        document.getElementById(
            "homeSection"
        ),

    library:
        document.getElementById(
            "librarySection"
        ),

    favorites:
        document.getElementById(
            "favoritesSection"
        )
};


navItems.forEach(item => {

    item.addEventListener("click", () => {

        const section =
            item.dataset.section;

        navItems.forEach(nav =>
            nav.classList.remove("active")
        );

        item.classList.add("active");


        Object.values(sections)
            .forEach(element =>
                element.classList.remove(
                    "active-section"
                )
            );


        sections[section]
            .classList.add(
                "active-section"
            );
    });

});


/* =========================================
   VIEW ALL
========================================= */

document
    .getElementById("viewAllBtn")
    .addEventListener("click", () => {

        document
            .querySelector(
                '[data-section="library"]'
            )
            .click();
    });


/* =========================================
   CLEAR LIBRARY
========================================= */

document
    .getElementById("clearLibraryBtn")
    .addEventListener("click", () => {

        if (!songs.length) {
            showToast("Library is already empty.");
            return;
        }


        const confirmed =
            window.confirm(
                "Remove all songs from your library?"
            );


        if (!confirmed) {
            return;
        }


        songs.forEach(song => {

            URL.revokeObjectURL(
                song.url
            );
        });


        songs = [];

        currentIndex = -1;

        audio.pause();

        audio.removeAttribute("src");

        audio.load();


        currentTitle.textContent =
            "No song selected";

        currentArtist.textContent =
            "Add music to start playing";

        currentCover.innerHTML =
            "<span>♫</span>";

        updatePlayButton(false);

        vinyl.classList.remove("playing");

        renderAll();

        showToast("Library cleared");
    });


/* =========================================
   THEME
========================================= */

const themeBtn =
    document.getElementById(
        "themeBtn"
    );


themeBtn.addEventListener(
    "click",
    () => {

        document.body.classList.toggle(
            "light"
        );

        const isLight =
            document.body.classList.contains(
                "light"
            );

        themeBtn.textContent =
            isLight ? "☾" : "☀";
    }
);


/* =========================================
   BROWSER BACK / FORWARD
========================================= */

document
    .getElementById("backBtn")
    .addEventListener("click", () => {

        window.history.back();
    });


document
    .getElementById("forwardBtn")
    .addEventListener("click", () => {

        window.history.forward();
    });


/* =========================================
   KEYBOARD SHORTCUTS
========================================= */

document.addEventListener(
    "keydown",
    (event) => {

        const tag =
            document.activeElement?.tagName;

        if (
            tag === "INPUT" ||
            tag === "TEXTAREA"
        ) {
            return;
        }


        if (event.code === "Space") {

            event.preventDefault();

            if (audio.paused) {
                playSong();
            } else {
                pauseSong();
            }
        }


        if (event.code === "ArrowRight") {

            audio.currentTime =
                Math.min(
                    audio.currentTime + 5,
                    audio.duration || Infinity
                );
        }


        if (event.code === "ArrowLeft") {

            audio.currentTime =
                Math.max(
                    audio.currentTime - 5,
                    0
                );
        }
    }
);


/* =========================================
   MEDIA SESSION
   PHONE LOCK SCREEN CONTROLS
========================================= */

function updateMediaSession() {

    if (
        !("mediaSession" in navigator) ||
        currentIndex === -1
    ) {
        return;
    }

    const song =
        songs[currentIndex];


    try {

        navigator.mediaSession.metadata =
            new MediaMetadata({
                title: song.title,
                artist: song.artist,
                album: "MyMusic"
            });

    } catch (error) {

        console.warn(
            "Media Session metadata unavailable."
        );
    }
}


if ("mediaSession" in navigator) {

    navigator.mediaSession.setActionHandler(
        "play",
        playSong
    );

    navigator.mediaSession.setActionHandler(
        "pause",
        pauseSong
    );

    navigator.mediaSession.setActionHandler(
        "previoustrack",
        () => {
            previousBtn.click();
        }
    );

    navigator.mediaSession.setActionHandler(
        "nexttrack",
        () => {
            nextBtn.click();
        }
    );
}


/* =========================================
   UPDATE MEDIA SESSION
========================================= */

audio.addEventListener(
    "play",
    updateMediaSession
);


/* =========================================
   INSTALLABLE APP
========================================= */

window.addEventListener(
    "beforeinstallprompt",
    (event) => {

        event.preventDefault();

        deferredInstallPrompt =
            event;

        const installBtn =
            document.getElementById(
                "installBtn"
            );

        installBtn.classList.remove(
            "hidden"
        );
    }
);


document
    .getElementById("installBtn")
    .addEventListener("click", async () => {

        if (!deferredInstallPrompt) {
            showToast(
                "Install option is not available yet."
            );

            return;
        }


        deferredInstallPrompt.prompt();

        await deferredInstallPrompt.userChoice;

        deferredInstallPrompt = null;

        document
            .getElementById("installBtn")
            .classList.add("hidden");
    });


window.addEventListener(
    "appinstalled",
    () => {

        showToast(
            "App installed successfully!"
        );
    }
);


/* =========================================
   INITIALIZE
========================================= */

renderAll();

updateMuteIcon();

updatePlayButton(false);

console.log(
    "MyMusic Player initialized successfully."
);
/* =========================================
   SERVICE WORKER
========================================= */

if ("serviceWorker" in navigator) {

    window.addEventListener("load", () => {

        navigator.serviceWorker
            .register("./service-worker.js")
            .then(() => {
                console.log(
                    "Service Worker registered."
                );
            })
            .catch(error => {
                console.error(
                    "Service Worker registration failed:",
                    error
                );
            });

    });

}