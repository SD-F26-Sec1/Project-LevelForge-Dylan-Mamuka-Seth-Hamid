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

async function renderLevelDocuments(levels: LevelDocument[]) {
    const resultsContainer = document.getElementById('results-container') as HTMLDivElement;
    resultsContainer.innerHTML = '';

    for (const level of levels) {
        const renderedLevelEntry = document.createElement("div")
        renderedLevelEntry.style = "border: black solid 1px;"
        renderedLevelEntry.innerHTML = `
            <p>${level.name}</p>
            <p>Author: ${level.author}</p>
            <p>Published at ${level.publishedAt}</p>
        `

        resultsContainer.append(renderedLevelEntry);
    }
}

export default async function initializeSearchForm(baseUrl: string) {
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
        await renderLevelDocuments(searchResults);
    })
}