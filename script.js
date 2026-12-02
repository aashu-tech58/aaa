
import { initializeApp } from
"https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";

import { getAuth, signInAnonymously } from
"https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

import {
    getStorage,
    ref,
    uploadBytes,
    getDownloadURL
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-storage.js";

// Firebase configuration
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_STORAGE_BUCKET",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// Anonymous login
await signInAnonymously(auth);

const uploadBtn = document.getElementById("uploadBtn");
const status = document.getElementById("status");

// Upload notes
uploadBtn.addEventListener("click", async () => {

    const name = document.getElementById("studentName").value.trim();
    const subject = document.getElementById("subject").value.trim();
    const semester = document.getElementById("semester").value;
    const file = document.getElementById("notesFile").files[0];

    if (!name || !subject || !semester || !file) {
        status.textContent = "Please fill all details!";
        return;
    }

    if (file.type !== "application/pdf") {
        status.textContent = "Only PDF files are allowed!";
        return;
    }

    if (file.size > 20 * 1024 * 1024) {
        status.textContent = "PDF must be under 20 MB!";
        return;
    }

    uploadBtn.disabled = true;
    status.textContent = "Uploading...";

    try {
        const fileName = Date.now() + "_" +
            file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

        const fileRef = ref(storage, "notes/" + fileName);

        await uploadBytes(fileRef, file, {
            contentType: "application/pdf"
        });

        const fileURL = await getDownloadURL(fileRef);

        await addDoc(collection(db, "notes"), {
            studentName: name,
            subject: subject,
            semester: semester,
            fileURL: fileURL,
            fileName: file.name,
            createdAt: serverTimestamp()
        });

        status.textContent = "Notes uploaded successfully!";

        document.getElementById("studentName").value = "";
        document.getElementById("subject").value = "";
        document.getElementById("semester").value = "";
        document.getElementById("notesFile").value = "";

        loadNotes();

    } catch (error) {
        console.error(error);
        status.textContent = "Upload failed: " + error.message;
    } finally {
        uploadBtn.disabled = false;
    }
});

// Display all notes
async function loadNotes() {

    const notesList = document.getElementById("notesList");

    try {
        const snapshot = await getDocs(collection(db, "notes"));

        const notes = [];

        snapshot.forEach((doc) => {
            notes.push(doc.data());
        });

        notes.sort((a, b) =>
            (b.createdAt?.seconds || 0) -
            (a.createdAt?.seconds || 0)
        );

        displayNotes(notes);

    } catch (error) {
        console.error(error);
        notesList.textContent = "Could not load notes.";
    }
}

// Show notes on screen
function displayNotes(notes) {

    const notesList = document.getElementById("notesList");
    notesList.replaceChildren();

    if (notes.length === 0) {
        notesList.textContent = "No notes uploaded yet.";
        return;
    }

    notes.forEach((note) => {

        const card = document.createElement("div");
        card.className = "note-card";

        const title = document.createElement("h3");
        title.textContent = note.subject;

        const student = document.createElement("p");
        student.textContent = "Uploaded by: " + note.studentName;

        const semester = document.createElement("p");
        semester.textContent = "Semester: " + note.semester;

        const read = document.createElement("a");
        read.href = note.fileURL;
        read.target = "_blank";
        read.rel = "noopener noreferrer";
        read.textContent = "Read PDF";

        const download = document.createElement("a");
        download.href = note.fileURL;
        download.target = "_blank";
        download.rel = "noopener noreferrer";
        download.download = note.fileName;
        download.textContent = "Download PDF";

        card.append(title, student, semester, read, download);
        notesList.appendChild(card);
    });
}

// Search notes by subject
document.getElementById("search").addEventListener("input", (e) => {

    const searchText = e.target.value.toLowerCase();

    getDocs(collection(db, "notes")).then((snapshot) => {

        const filtered = [];

        snapshot.forEach((doc) => {
            const note = doc.data();

            if (note.subject.toLowerCase().includes(searchText)) {
                filtered.push(note);
            }
        });

        displayNotes(filtered);
    });
});

// Load notes when website opens
loadNotes();
