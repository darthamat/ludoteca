import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDRJzjmWyWeFKCu2vxuQoQsiCfHjy5ufYc",
  authDomain: "ludotecaybiblioteca.firebaseapp.com",
  projectId: "ludotecaybiblioteca",
  storageBucket: "ludotecaybiblioteca.firebasestorage.app",
  messagingSenderId: "240120294378",
  appId: "1:240120294378:web:c81859c7145dfbc951e093"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);