import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAJQICcwHO402XFOfjZhKUj3ksk3HHQoo8",
  authDomain: "king-of-the-rats.firebaseapp.com",
  projectId: "king-of-the-rats",
  storageBucket: "king-of-the-rats.firebasestorage.app",
  messagingSenderId: "1090887788118",
  appId: "1:1090887788118:web:1bd25a0882ec1444fcfdf7",
  measurementId: "G-3RVPQBSZSD"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const db = getFirestore(app);
