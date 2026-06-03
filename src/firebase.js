// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCYiqXeIv-Yzs9lXbL6ByRHtj3H_N4WV3c",
  authDomain: "rickshaw-management-app.firebaseapp.com",
  projectId: "rickshaw-management-app",
  storageBucket: "rickshaw-management-app.firebasestorage.app",
  messagingSenderId: "812151066785",
  appId: "1:812151066785:web:c530d99cb3b7bf3f7160e0",
  measurementId: "G-BJKSH6MGYT"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);