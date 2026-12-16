import { createRoot } from "react-dom/client";
import { Home } from "./pages/Home.jsx";
import { FindTutor } from "./pages/FindTutor.jsx";
import { SignIn, SignUp } from "./pages/Auth.jsx";
import { Account } from "./pages/Account.jsx";
import { EventForm } from "./pages/EventForm.jsx";
import { getUser } from "./common.js";
import "./styles.css";

const pages = {
	"/": [Home, "JAC-OFT"],
	"/index.html": [Home, "JAC-OFT"],
	"/find-tutor.html": [FindTutor, "Find a Tutor"],
	"/sign-in.html": [SignIn, "Sign In"],
	"/sign-up.html": [SignUp, "Sign Up"],
	"/account.html": [Account, "My Account"],
	"/book-event.html": [EventForm, "Book a Session"],
	"/create-event.html": [EventForm, "Create Availability Slot"],
};

const [Page, title] = pages[window.location.pathname] || pages["/"];
document.title = title;

createRoot(document.getElementById("root")).render(
	<Page
		user={getUser()}
		booking={window.location.pathname === "/book-event.html"}
	/>,
);
