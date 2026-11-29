import axios from "axios";
import { BackendServer, discoverBackends } from "./discoverBackends.js";

export const probeBackendServers = async () => {
    const servers: BackendServer[] = await discoverBackends();

    return Promise.all(
        servers.map((server) => {
            const checkedAt = new Date().toISOString();
            const startedAt = performance.now();

            return axios.get(
                `http://${server.name}:8080/`,
                {
                    timeout: 7000,
                    validateStatus: () => true
                }
            )
            .then((response) => ({
                name: server.name,
                statusCode: response.status,
                reachable: true,
                checkedAt,
                duration: Math.round(performance.now() - startedAt),
                probeStatus: "SUCCESS",
            }))
            .catch((error) => ({
                name: server.name,
                statusCode: null,
                reachable: false,
                checkedAt,
                duration: Math.round(performance.now() - startedAt),
                probeStatus: axios.isAxiosError(error) && error.code === "ECONNABORTED" ? "TIMEOUT" : "CONNECTION_ERROR",
                error: axios.isAxiosError(error) ? error.message : "Unknown error"
            }));
        })
    )
};