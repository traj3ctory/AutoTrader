import { createApp } from "vue";
import { createPinia } from "pinia";
import AuthGate from "./components/AuthGate.vue";
import "./assets/styles/main.css";

const app = createApp(AuthGate);
app.use(createPinia());
app.mount("#app");
