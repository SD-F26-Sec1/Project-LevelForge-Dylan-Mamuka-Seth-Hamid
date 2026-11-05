export default class ApiClient {
    #baseUrl: string;
    #token: string = "";

    constructor(baseUrl: string, token: string = "") {
        this.#baseUrl = baseUrl;
        this.#token = token;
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
}
