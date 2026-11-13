import {LevelDocument} from "./level";

interface SearchQuery {
    query: string;
}

function isSearchQuery(searchQuery: unknown): searchQuery is SearchQuery {
    return <boolean>(
        searchQuery &&
        typeof searchQuery === "object" &&
        "query" in searchQuery &&
        typeof searchQuery.query === "string"
    )
}

async function searchLevels(baseUrl: string, query: string) {
    const response = await fetch(`${baseUrl}/api/levels?query=${query}`, {})

    if (!response.ok) throw new Error(response.statusText);

    return await response.json() as LevelDocument[];
}

function appendTextToElement(htmlElement: HTMLElement, text: string) {
    const textElement = document.createElement("p")
    textElement.textContent = text

    htmlElement.appendChild(textElement)
}

function renderLevelDocument(level: LevelDocument, onClickLoadLevel: (levelDocument: LevelDocument) => void) {
    const renderedLevelEntry = document.createElement("div")
    renderedLevelEntry.style = "border: black solid 1px;"

    appendTextToElement(renderedLevelEntry, level.name)
    appendTextToElement(renderedLevelEntry, `Author: ${level.author || "unknown"}`)
    appendTextToElement(renderedLevelEntry, `Published at ${level.publishedAt || "unknown"}`)
    appendTextToElement(renderedLevelEntry, `Rating: ?/5`)

    const loadLevel = document.createElement("button")
    loadLevel.textContent = "Play Level"

    loadLevel.addEventListener("click", () => {
        onClickLoadLevel(level)
    })

    renderedLevelEntry.appendChild(loadLevel)

    return renderedLevelEntry
}

async function renderLevelDocuments(levels: LevelDocument[], onClickLoadLevel: (levelDocument: LevelDocument) => void) {
    const resultsContainer = document.getElementById('results-container') as HTMLDivElement;
    resultsContainer.innerHTML = '';

    for (const level of levels) {
        const renderedLevelEntry = renderLevelDocument(level, onClickLoadLevel);

        resultsContainer.append(renderedLevelEntry);
    }
}

export default async function initializeSearchForm(baseUrl: string, onClickLoadLevel: (levelDocument: LevelDocument) => void) {
    const searchFormElement = document.getElementById('search-form') as HTMLFormElement;

    searchFormElement.addEventListener('submit', async (event) => {
        event.preventDefault();

        const formData = new FormData(searchFormElement);
        const searchQuery = Object.fromEntries(formData);

        if (!isSearchQuery(searchQuery)) {
            return;
        }

        if (searchQuery.query.length == 0) {
            return;
        }

        const searchResults = await searchLevels(baseUrl, searchQuery.query);
        await renderLevelDocuments(searchResults, onClickLoadLevel);
    })
}