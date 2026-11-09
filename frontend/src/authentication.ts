import ApiClient from "./ApiClient";
import { saveSession } from "./sharing";

const registerFormElement = document.getElementById("register-form") as HTMLFormElement;
const loginFormElement = document.getElementById("login-form") as HTMLFormElement;

interface UserBodyDto {
    username: string;
    password: string;
}

function isUserBodyDto(dto: unknown): dto is UserBodyDto {
    return <boolean>(
        dto &&
        typeof dto === "object" &&
        "username" in dto &&
        "password" in dto &&
        typeof dto.username === "string" &&
        typeof dto.password === "string"
    )
}

/**
 * Sets up the event listeners for both registration and login forms
 * @param apiBase The URL of the backend
 */
export default function initializeAuthentication(apiBase: string) {
    registerFormElement.addEventListener("submit", async (event) => {
        event.preventDefault();

        const formData = new FormData(registerFormElement);
        const userDto = Object.fromEntries(formData);

        if (!isUserBodyDto(userDto)) {
            return;
        }

        const response = await fetch(`${apiBase}/api/auth/register`, {
            method: "POST",
            body: JSON.stringify(userDto),
            headers: {
                "Content-Type": "application/json",
            }
        });

        if (response.ok) {
            alert("User registered successfully!");
        }
    })

    loginFormElement.addEventListener("submit", async (event) => {
        event.preventDefault();
        const formData = new FormData(loginFormElement);
        const userDto = Object.fromEntries(formData);

        if (!isUserBodyDto(userDto)) {
            return;
        }

        // Not quite correct, should probably be in a singleton
        const client = new ApiClient(apiBase);
        const success = await client.login(userDto.username, userDto.password);

        if (success) {
            // Remember the login so the editor can publish levels with it.
            saveSession({ username: userDto.username, token: client.token });
            alert(`Logged in successfully as '${userDto.username}'!`);
        }
    })
}