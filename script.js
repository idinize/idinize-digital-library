

/* =========================================
   IDInize Digital Library
   Version 1.0
   JavaScript Application
========================================= */

"use strict";

const API_URL =
    "https://script.google.com/macros/s/AKfycbxmQ6luVrW2OkBWbiShs6GI_X-oKjX4Yw3kRVyvveB7gYc0tw8t4nae1ovAEjqtjQfKjA/exec";

let allBooks = [];

const $ = (id) => document.getElementById(id);

const clean = (value) => String(value ?? "").trim();

const isFeatured = (book) =>
    book.Featured === true ||
    clean(book.Featured).toLowerCase() === "true";

/* =========================================
   Initialize
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    $("searchButton").addEventListener("click", () => {
        renderBooks();
        $("library").scrollIntoView({
            behavior: "smooth"
        });
    });

    $("searchInput").addEventListener("input", renderBooks);

    $("searchInput").addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            $("searchButton").click();
        }
    });

    $("categoryFilter").addEventListener("change", () => {
        updateSubcategories();
        renderBooks();
    });

    $("subcategoryFilter").addEventListener("change", renderBooks);
    $("languageFilter").addEventListener("change", renderBooks);

    loadBooks();

});

/* =========================================
   Load Books from API
========================================= */

async function loadBooks() {

    $("loading").hidden = false;
    $("errorMessage").hidden = true;

    try {

        const response = await fetch(API_URL, {
            method: "GET",
            redirect: "follow",
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }

        const data = await response.json();

        if (!data.success || !Array.isArray(data.books)) {
            throw new Error("Invalid API response");
        }

        allBooks = data.books.filter((book) =>
            clean(book.Status) === "เผยแพร่" &&
            clean(book.Copyright_Status) === "อนุญาตให้เผยแพร่"
        );

        updateStatistics();
        initializeFilters();
        renderFeaturedBooks();
        renderBooks();

    } catch (error) {

        console.error("IDInize API Error:", error);

        $("errorMessage").textContent =
            "ไม่สามารถโหลดข้อมูลหนังสือได้ กรุณาลองใหม่อีกครั้ง";

        $("errorMessage").hidden = false;

    } finally {

        $("loading").hidden = true;

    }

}

/* =========================================
   Statistics
========================================= */

function updateStatistics() {

    const categories = new Set(
        allBooks.map((book) => clean(book.Category))
            .filter(Boolean)
    );

    $("totalBooks").textContent =
        allBooks.length.toLocaleString("th-TH");

    $("totalCategories").textContent =
        categories.size.toLocaleString("th-TH");

    $("totalFeatured").textContent =
        allBooks.filter(isFeatured).length.toLocaleString("th-TH");

}

/* =========================================
   Filters
========================================= */

function populateSelect(id, values, defaultText) {

    const select = $(id);

    select.replaceChildren(
        new Option(defaultText, "")
    );

    const uniqueValues = [...new Set(
        values.map(clean).filter(Boolean)
    )].sort((a, b) => a.localeCompare(b, "th"));

    uniqueValues.forEach((value) => {
        select.add(new Option(value, value));
    });

}

function initializeFilters() {

    populateSelect(
        "categoryFilter",
        allBooks.map((book) => book.Category),
        "ทุกหมวดหมู่"
    );

    populateSelect(
        "languageFilter",
        allBooks.map((book) => book.Language),
        "ทุกภาษา"
    );

    updateSubcategories();

}

function updateSubcategories() {

    const category = $("categoryFilter").value;

    const books = allBooks.filter((book) =>
        !category || clean(book.Category) === category
    );

    populateSelect(
        "subcategoryFilter",
        books.map((book) => book.Subcategory),
        "ทุกหมวดหมู่ย่อย"
    );

}

/* =========================================
   Search and Filter Books
========================================= */

function renderBooks() {

    const keyword = clean($("searchInput").value).toLowerCase();
    const category = $("categoryFilter").value;
    const subcategory = $("subcategoryFilter").value;
    const language = $("languageFilter").value;

    const filteredBooks = allBooks.filter((book) => {

        const searchableText = [
            book.Book_ID,
            book.Title,
            book.Author,
            book.Keywords,
            book.Description,
            book.Category,
            book.Subcategory,
            book.Publisher,
            book.ISBN
        ].map(clean).join(" ").toLowerCase();

        return (
            (!keyword || searchableText.includes(keyword)) &&
            (!category || clean(book.Category) === category) &&
            (!subcategory || clean(book.Subcategory) === subcategory) &&
            (!language || clean(book.Language) === language)
        );

    });

    $("resultCount").textContent =
        `พบหนังสือ ${filteredBooks.length.toLocaleString("th-TH")} รายการ`;

    renderCollection("bookList", filteredBooks);

}

/* =========================================
   Featured Books
========================================= */

function renderFeaturedBooks() {

    const featuredBooks = allBooks.filter(isFeatured);

    renderCollection("featuredBooks", featuredBooks);

}

/* =========================================
   Safe URL
========================================= */

function safeURL(value) {

    try {

        const url = new URL(clean(value));

        return url.protocol === "https:" ||
               url.protocol === "http:"
            ? url.href
            : "";

    } catch {

        return "";

    }

}

/* =========================================
   Book Cover
========================================= */

function getCoverURL(value) {

    const url = safeURL(value);

    if (!url) return "";

    const parsed = new URL(url);

    if (parsed.hostname === "drive.google.com") {

        const match = parsed.pathname.match(
            /\/file\/d\/([a-zA-Z0-9_-]+)/
        );

        const fileId = match
            ? match[1]
            : parsed.searchParams.get("id");

        if (fileId && /^[a-zA-Z0-9_-]+$/.test(fileId)) {
            return `https://drive.google.com/thumbnail?id=${fileId}&sz=w600`;
        }

    }

    return url;

}

/* =========================================
   Create Elements
========================================= */

function createElement(tag, className, content) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (content !== undefined) {
        element.textContent = content;
    }

    return element;

}

function createLink(label, url, className) {

    const link = createElement("a", className, label);

    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    return link;

}

/* =========================================
   Book Card
========================================= */

function createBookCard(book) {

    const card = createElement("article", "book-card");

    const cover = createElement("div", "book-cover");

    const coverURL = getCoverURL(book.Cover_URL);

    const placeholder = createElement(
        "div",
        "cover-placeholder",
        "IDInize Digital Library"
    );

    if (coverURL) {

        const image = document.createElement("img");

        image.src = coverURL;
        image.alt = "ปกหนังสือ " + clean(book.Title);
        image.loading = "lazy";

        image.addEventListener("error", () => {
            cover.replaceChildren(placeholder);
        });

        cover.appendChild(image);

    } else {

        cover.appendChild(placeholder);

    }

    card.appendChild(cover);

    const content = createElement("div", "book-content");

    content.appendChild(
        createElement(
            "span",
            "book-category",
            clean(book.Category) || "ไม่ระบุหมวดหมู่"
        )
    );

    content.appendChild(
        createElement(
            "h3",
            "book-title",
            clean(book.Title) || "ไม่ระบุชื่อหนังสือ"
        )
    );

    content.appendChild(
        createElement(
            "p",
            "book-author",
            "ผู้แต่ง: " + (clean(book.Author) || "ไม่ระบุ")
        )
    );

    const metadata = [
        clean(book.Publication_Year)
            ? "ปี " + clean(book.Publication_Year) : "",
        clean(book.Language),
        clean(book.Pages)
            ? clean(book.Pages) + " หน้า" : ""
    ].filter(Boolean).join(" | ");

    content.appendChild(
        createElement("p", "book-meta", metadata)
    );

    content.appendChild(
        createElement(
            "p",
            "book-description",
            clean(book.Description)
        )
    );

    const actions = createElement("div", "book-actions");

    const pdfURL = safeURL(book.PDF_URL);
    const sourceURL = safeURL(book.Source_URL);

    if (pdfURL) {

        actions.appendChild(
            createLink(
                "อ่านหนังสือ",
                pdfURL,
                "btn btn-primary"
            )
        );

    } else {

        actions.appendChild(
            createElement(
                "span",
                "book-unavailable",
                "ยังไม่มีไฟล์สำหรับอ่าน"
            )
        );

    }

    if (sourceURL) {

        actions.appendChild(
            createLink(
                "แหล่งที่มา",
                sourceURL,
                "btn btn-secondary"
            )
        );

    }

    content.appendChild(actions);

    card.appendChild(content);

    return card;

}

/* =========================================
   Render Book Collection
========================================= */

function renderCollection(containerId, books) {

    const container = $(containerId);

    container.replaceChildren();

    if (books.length === 0) {

        container.appendChild(
            createElement(
                "p",
                "empty-state",
                "ยังไม่มีหนังสือในรายการนี้"
            )
        );

        return;

    }

    const fragment = document.createDocumentFragment();

    books.forEach((book) => {
        fragment.appendChild(createBookCard(book));
    });

    container.appendChild(fragment);

}
