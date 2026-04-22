import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./config";

export async function loginUser(email, password) {
  try {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = credential.user;

    console.log("LOGIN AUTH SUCCESS UID:", firebaseUser.uid);
    console.log("LOGIN AUTH SUCCESS EMAIL:", firebaseUser.email);

    const userRef = doc(db, "users", firebaseUser.uid);
    const userSnap = await getDoc(userRef);

    console.log("USER DOC EXISTS:", userSnap.exists());

    if (!userSnap.exists()) {
      throw new Error("USER_PROFILE_NOT_FOUND");
    }

    return {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      ...userSnap.data(),
    };
  } catch (error) {
    console.error("LOGIN USER ERROR FULL:", error);
    console.error("LOGIN USER ERROR CODE:", error.code);
    console.error("LOGIN USER ERROR MESSAGE:", error.message);
    throw error;
  }
}

export async function logoutUser() {
  await signOut(auth);
}