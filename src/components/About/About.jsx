import React from 'react';
import './About.css';
import TextFillOnScroll from '../animations/TextFillOnScroll';

const About = () => {
  return (
    <section id="about" className="about-brutal">
      <div className="about-content">
        <div className="brutal-header">

          <h2 className="brutal-heading">SYSTEM<br/>OVERVIEW</h2>
        </div>

        <div className="about-body">
          <p className="about-text">
            I'm Babu B, a Python Full Stack Developer passionate about building scalable, reliable, and user-centric software solutions. With professional experience as an SDE Intern at MUA Technologies Pvt. Ltd. and a Software Engineer Intern at Code Wild Tech, I've gained practical expertise in full-stack development, backend engineering, and database management.
          </p>
          <p className="about-text">
            My technical toolkit includes Python, FastAPI, React.js, JavaScript, SQL, PostgreSQL, Appwrite, REST APIs, Docker, and cloud deployment, along with experience in AI-powered application development.
          </p>
          <p className="about-text">
            One of my significant milestones is developing the <a className="about-link" href="https://imofexams.com" target="_blank" rel="noopener noreferrer">IMOF Exam Portal</a>, my first real-world client project — a production-ready online Olympiad examination platform with a self-hosted backend deployed on Hostinger VPS. I've also developed <strong>SpotiBase</strong>, a cross-platform music streaming application, and <strong>Smart Mentis</strong>, an AI-powered career guidance platform.
          </p>
          <p className="about-text">
            Beyond development, I'm an active open-source contributor, event coordinator at INTELINFO 2K25, and volunteer at VGLUG. I've also secured three first prizes in technical paper presentations and participated in a 24-hour hackathon.
          </p>
          <p className="about-text">
            I'm committed to writing clean code, solving real-world challenges, continuously expanding my technical expertise, and delivering software that creates meaningful impact.
          </p>
        </div>
      </div>
    </section>
  );
};

export default About;
