import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyANus89ngnxVL3mqL2bQU7P8crAKHsYIZg",
  authDomain: "shanum-v2.firebaseapp.com",
  projectId: "shanum-v2",
  storageBucket: "shanum-v2.firebasestorage.app",
  messagingSenderId: "410078793778",
  appId: "1:410078793778:web:a7447bbb889cb2b124ec2b",
  measurementId: "G-R5600YB6CG"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);