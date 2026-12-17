import React, { useEffect, useRef, useState } from 'react';
import './Projects.css';
import WebGLScrollSync from '../animations/WebGLScrollSync';
import HoloArtifact from './HoloArtifact';

const projectData = [
  {
    title: 'IMOF Exam Portal',
    description: 'A production-level online examination platform built for IMOF, my first client project — featuring student management, class-wise question banks, digital assessments, and a self-hosted Appwrite backend deployed on Hostinger VPS via Docker.',
    tech: ['React.js', 'JavaScript', 'Appwrite', 'Docker', 'Hostinger VPS'],
    domain: 'Online Examination Platform',
    artifact: 'portal',
    id: '01'
  },
  {
    title: 'SpotiBase',
    description: 'A modern, cross-platform music streaming application built with React Native and Expo, focused on seamless audio streaming, music discovery, intuitive navigation, and cloud-based media management using Supabase and Cloudflare R2.',
    tech: ['React Native', 'Expo', 'JavaScript', 'Supabase', 'Cloudflare R2'],
    domain: 'Music Streaming',
    artifact: 'vinyl',
    id: '02'
  },
  {
    title: 'Smart Mentis',
    description: 'A comprehensive AI-driven career guidance system designed to help individuals make informed career decisions by holistically assessing aptitude and interests.',
    tech: ['React js', 'Fast API', 'Firebase'],
    domain: 'Smart Education',
    artifact: 'neural',
    id: '03'
  },
  {
    title: 'Zomato Delivery Analytics',
    description: 'Analyzing Zomato delivery data to optimize delivery routes and improve customer satisfaction.',
    tech: ['Metabase', 'Pandas'],
    domain: 'Data Analytics',
    artifact: 'chart',
    id: '04'
  },
  {
    title: 'SOS Emergency System',
    description: 'A critical safety infrastructure designed for instantaneous emergency response. Features one-tap SOS alerting, real-time GPS synchronization, and automated multi-channel notifications to trusted responder networks.',
    tech: ['React Native', 'Firebase', 'Live GPS'],
    domain: 'Public Safety',
    artifact: 'beacon',
    id: '05'
  },
  {
    title: 'Kiba',
    description: 'A premium, atmospheric 1:1 messaging ecosystem featuring Obsidian and Mocha themes. Engineered with WebRTC for secure calling and Supabase for real-time synchronization and secure data architecture.',
    tech: ['React Native', 'Supabase', 'WebRTC'],
    domain: 'Chat Mobile Application',
    artifact: 'rings',
    id: '06'
  },
];

const ProjectCard = ({ project, index }) => {
  const cardRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [hot, setHot] = useState(false);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          setRevealed(true);
          io.disconnect();
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const handlePointerMove = (event) => {
    if (event.pointerType !== 'mouse') return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    pointerRef.current = { x: px * 2 - 1, y: py * 2 - 1 };
    el.style.setProperty('--rx', `${((py - 0.5) * 9).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${((0.5 - px) * 11).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    if (!hot) setHot(true);
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (el) {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--mx', '50%');
      el.style.setProperty('--my', '0%');
    }
    pointerRef.current = { x: 0, y: 0 };
    setHot(false);
  };

  const titleId = `project-title-${project.id}`;

  return (
    <article
      ref={cardRef}
      className={`pcard${hot ? ' is-hot' : ''}${revealed ? ' is-in' : ''}`}
      style={{ '--i': index }}
      data-testid="project-card"
      aria-labelledby={titleId}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
    >
      <span className="pcard__shadow" aria-hidden="true" />

      <div className="pcard__stack">
        <div className="pcard__stage" aria-hidden="true">
          <span className="pcard__ghost">{project.id}</span>
          <span className="pcard__baytag">MOD_{project.id} // HOLO</span>
          <span className="pcard__ticks" />
          <HoloArtifact variant={project.artifact} hot={hot} pointerRef={pointerRef} />
        </div>

        <div className="pcard__face">
          <span className="pcard__spot" aria-hidden="true" />
          <div className="pcard__head">
            <span className="pcard__idx">[{project.id}]</span>
            <span className="pcard__domain">{project.domain}</span>
          </div>
          <h3 className="pcard__title" id={titleId}>{project.title}</h3>
          <p className="pcard__desc">{project.description}</p>
          <ul className="pcard__tags">
            {project.tech.map((t) => (
              <li className="pcard__tag" key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
};

const Projects = () => {
  return (
    <section id="projects" className="projects-container">
      <WebGLScrollSync />

      <div className="projects-content">
        <div className="projects-intro">
          <h2 className="brutal-heading">CODE &<br />SYSTEMS</h2>
          <p className="projects-meta">
            <span>06 MODULES</span>
            <span aria-hidden="true">//</span>
            <span>CLIENT &amp; PERSONAL BUILDS</span>
          </p>
        </div>

        <div className="projects-grid">
          {projectData.map((project, idx) => (
            <ProjectCard key={project.id} project={project} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Projects;
