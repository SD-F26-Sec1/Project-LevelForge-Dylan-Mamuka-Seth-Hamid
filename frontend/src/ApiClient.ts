export default class ApiClient {
    #baseUrl: string;
    #token: string = "";

    constructor(baseUrl: string, token: string = "") {
        this.#baseUrl = baseUrl;
        this.#token = token;
    }

    /** The JWT from the last successful login, or "" if not logged in. */
    get token(): string {
        return this.#token;
    }

    async login(username: string, password: string) {
        const response = await fetch(`${this.#baseUrl}/api/auth/login`, {
            method: "POST",
            body: JSON.stringify({username, password}),
            headers: {
                "Content-Type": "application/json",
                "Accept": "text/plain",
            }
        });

        if (response.ok) {
            this.#token = await response.text();
        }

        return response.ok;
    }

    /**
     * Checks if a session token is set.
     * @return {boolean} True if a session token is set.
     */
    hasToken() {
        return this.#token.length > 0;
    }
}
