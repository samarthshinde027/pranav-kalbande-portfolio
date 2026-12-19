import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ArrowRight, Menu, X, Instagram, Linkedin, Mail, Layers3, Compass, Ruler, ScanLine, Download, MapPin, Camera, Leaf, House, Building2, Landmark } from "lucide-react";
import "./styles.css";

const EMAIL = "pranavkalbande6@gmail.com";
import { projects as defaultProjects } from "./projects.mjs";
import { PortfolioExtras, ProjectPage, Assistant, ContactForm, BrandMark, usePortfolio } from "./extras.jsx";
import "./extras.css";
import Admin4 from "./admin4.jsx";
import {defaultContent} from "./content.mjs";
import "./v4.css";
const lines=s=>s.split("\n").map(x=>x.split("|"));
const tags=s=>s.split(",").map(x=>x.trim()).filter(Boolean);

const filters = ["All", "Cultural", "Hospitality", "Civic", "Commercial", "Interior"];

function Header({inside=false,content=defaultContent}) {
  const [open, setOpen] = useState(false);
  const links = [["Home","#top"],["About","#about"],["Skills","#skills"],["Projects","#work"],["Explore","#explore"],["Contact","#contact"]];
  return <header className="header">
    <a className="brand" href="/#top" aria-label="Pranav Kalbande home"><BrandMark/><span>{content.name.toUpperCase()}<small>ARCHITECTURE PORTFOLIO</small></span></a>
    <nav className={open ? "nav nav-open" : "nav"} aria-label="Main navigation">
      {links.map(([label,href])=><a key={href} href={inside?"/"+href:href} onClick={()=>setOpen(false)}>{label}</a>)}
    </nav>
    <a className="pill header-cta" href={inside?"/#contact":"#contact"}>Let's connect <span><ArrowUpRight size={15}/></span></a>
    <button className="menu-toggle" type="button" onClick={()=>setOpen(v=>!v)} aria-label={open?"Close navigation menu":"Open navigation menu"} aria-expanded={open}>{open?<X/>:<Menu/>}</button>
  </header>;
}

function ProjectModal({project,close}) {
  useEffect(()=>{
    const onKey=e=>e.key==="Escape"&&close();
    window.addEventListener("keydown",onKey); document.body.style.overflow="hidden";
    return ()=>{window.removeEventListener("keydown",onKey);document.body.style.overflow="";};
  },[close]);
  return <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={e=>e.target===e.currentTarget&&close()}>
    <motion.article role="dialog" aria-modal="true" aria-label={project.title} className="project-modal" initial={{y:35,opacity:0}} animate={{y:0,opacity:1}} exit={{y:25,opacity:0}} transition={{duration:.35}}>
      <button autoFocus className="modal-close" type="button" onClick={close} aria-label="Close project"><X/></button>
      <div className="modal-image" style={{backgroundImage:`url(${project.image})`}} />
      <div className="modal-content">
        <div className="eyebrow">{project.number} / ACADEMIC PROJECT / MATERIALS PENDING</div>
        <h2>{project.title}</h2><p className="modal-type">{project.subtitle}</p><p className="modal-description">{project.description}</p>
        <div className="focus-list"><span>PROJECT AREAS</span>{project.focus.map(x=><b key={x}>{x}</b>)}</div>
        <div className="project-material-note"><strong>Project documentation to be added</strong><p>Site analysis · Concept development · Plans · Elevations · Sections · 3D visualisations · Sketches · Final presentation sheets</p></div>
        <a className="pill" href={`/projects/${project.id}`}>Open full project <span><ArrowRight size={16}/></span></a><p className="disclaimer">{project.imageOriginal?"Project image supplied by the portfolio administrator.":"The image shown is a visual placeholder, not a photograph or render of this project."}</p>
      </div>
    </motion.article>
  </motion.div>;
}

function Home({projects,content}) {
  const [activeProject,setActiveProject]=useState(null);
  const [filter,setFilter]=useState("All");
  const filters=["All",...new Set(projects.map(p=>p.type))];
  const visibleProjects=projects.filter(p=>filter==="All"||p.type===filter);
  useEffect(()=>{
    const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in-view");observer.unobserve(e.target);}}),{threshold:.12});
    document.querySelectorAll(".reveal").forEach(el=>observer.observe(el));
    return ()=>{observer.disconnect();};
  },[]);
  return <>
    <div className="site-shell">
    <main>
      <section className="hero" id="top">
        <div className="hero-backdrop" style={{backgroundImage:`linear-gradient(180deg,#1a222bb8 0%,#24313d30 34%,#19181710 55%,#111110e8 100%),url(${content.heroImage})`}}/>
        <Header content={content}/>
        <motion.div className="hero-title" initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{duration:.75}}>
          <h1>{content.heroFirst} <span>{content.heroLast}</span></h1>
          <p>{content.role}</p>
        </motion.div>
        <div className="hero-bottom">
          <div className="hero-copy"><h2>{content.heroTitle}</h2><p>{content.heroText}</p><span><MapPin size={14}/> {content.location}</span></div>
          <a href="#work" className="pill hero-cta">View selected work <span><ArrowRight size={17}/></span></a>
          <div className="hero-stats"><div><strong>{String(projects.length).padStart(2,"0")}</strong><small>Academic projects</small></div><div><strong>{content.degree}</strong><small>{content.education}</small></div><div><strong>{content.city}</strong><small>{content.location}</small></div></div>
        </div>
        <a className="image-caption" href={content.heroCreditUrl||undefined} target="_blank" rel="noreferrer">{content.heroCredit} <ArrowUpRight size={10}/></a>
      </section>
      <section className="intro panel" id="about">
        <div className="about-copy">
          <p className="eyebrow">ABOUT PRANAV</p>
          <h2>{content.aboutTitle}</h2>
          <p>{content.aboutText}</p>
          <p>{content.aboutMore}</p>
          <div className="values">{lines(content.values).filter(x=>x[0]).map(([title,desc],i)=>{const Icon=[Compass,Leaf,Ruler][i%3];return <div key={i}><Icon/><h3>{title}</h3><p>{desc}</p></div>})}</div>
          <a className="outline-pill" href="#skills">Explore my approach <ArrowUpRight size={14}/></a>
        </div>
        <div className="about-image"><img src={content.aboutImage} loading="lazy" alt="Illustrative contemporary interior"/><div className="education-card"><small>EDUCATION</small><strong>{content.degree}</strong><p>{content.college}</p><small>{content.education}</small></div></div>
      </section>

      <section className="approach section-pad" id="skills">
        <div className="section-kicker reveal"><span>SKILLS & INTERESTS</span></div>
        <div className="approach-head reveal"><h2>{content.skillsTitle}</h2><p>{content.skillsText}</p></div>
        <div className="approach-grid">{lines(content.skillCards).filter(x=>x[0]).map(([title,desc],i)=>{const Icon=[Building2,Leaf,House,Camera][i%4];return <div className="approach-item reveal" key={i}><span className="approach-icon"><Icon/></span><h3>{title}</h3><p>{desc}</p></div>})}</div>
        <div className="software reveal"><span>SOFTWARE TOOLKIT · OVERALL LEVEL: {content.softwareLevel.toUpperCase()}</span><div>{tags(content.software).map(s=><b key={s}>{s}</b>)}</div></div>
        <div className="interest-tags reveal"><span>ARCHITECTURAL INTERESTS</span><div>{tags(content.interests).map(x=><b key={x}>{x}</b>)}</div></div>
      </section>

      <section className="work section-pad" id="work">
        <div className="section-kicker reveal"><span>SELECTED WORK</span></div>
        <div className="work-heading reveal"><h2>{content.workTitle}</h2><p>{content.workText}</p></div>
        <div className="filters reveal">{filters.map(c=><button type="button" key={c} className={filter===c?"filter active":"filter"} aria-pressed={filter===c} onClick={()=>setFilter(c)}>{c}</button>)}</div>
        <div className="project-grid">{visibleProjects.map((p,i)=><motion.button type="button" layout key={p.id} className={`project-card project-${i+1}`} onClick={()=>setActiveProject(p)} aria-label={`View ${p.title} project details`} initial={false} transition={{duration:.25}}>
          <div className="project-image"><img src={p.image} alt={p.imageOriginal?p.title:`${p.title} visual placeholder`} loading="lazy"/><span className="project-open"><ArrowUpRight/></span></div>
          <div className="project-info"><div><h3>{p.title}</h3><p>{p.subtitle}</p></div></div>
        </motion.button>)}</div>
        <p className="work-footnote">* Project titles are supplied by Pranav. Images marked as illustrative are placeholders and do not represent the actual projects.</p>
      </section>

      {projects.length>0&&<section className="featured panel"><div className="featured-copy"><p className="eyebrow">FEATURED ACADEMIC PROJECT</p><h2>{projects[0].title}.</h2><p>{projects[0].subtitle}</p><ul>{projects[0].focus.map(f=><li key={f}>{f}</li>)}</ul><button className="outline-pill" type="button" onClick={()=>setActiveProject(projects[0])}>View project <ArrowUpRight size={15}/></button></div><div className="featured-image"><img src={projects[0].image} alt={projects[0].imageOriginal?projects[0].title:"Illustrative exterior, not actual project"} loading="lazy"/><small>{projects[0].imageOriginal?"Project imagery":"Illustrative imagery"}</small></div></section>}
      <PortfolioExtras content={content}/>
      <section className="philosophy panel"><div><p className="eyebrow">DESIGN PHILOSOPHY</p><h2>{content.philosophyTitle}</h2></div><blockquote>“{content.philosophy}”<cite>— {content.name}</cite></blockquote></section>
      <section className="experience section-pad" id="experience">
        <div className="section-kicker reveal"><span>EXPERIENCE & ACHIEVEMENTS</span></div>
        <div className="experience-copy reveal"><h2>{content.experienceTitle}</h2><p>{content.experience}</p></div>
      </section>

      <section className="resume section-pad" id="resume"><div className="section-kicker reveal"><span>RESUME</span></div><div className="resume-row reveal"><div><h2>{content.resumeTitle}</h2><p>{content.resumeText}</p></div><div className="download-actions"><a className="resume-button" href={content.cv} download>{content.cvLabel} <Download size={16}/></a><a className="resume-button" href={content.portfolioPdf} download>{content.portfolioLabel} <Download size={16}/></a><a className="text-link" href={`mailto:${content.email}?subject=Request%20for%20Pranav%20Kalbande%20CV`}>Request official CV <ArrowUpRight size={14}/></a></div></div></section>

      <section className="contact panel" id="contact"><div className="contact-copy"><p className="eyebrow">LET'S CONNECT</p><h2>{content.contactTitle}</h2><p>{content.contactText}</p><a className="email-link" href={`mailto:${content.email}`}><Mail size={16}/> {content.email}</a><p className="location"><MapPin size={15}/> {content.location}</p></div><ContactForm/></section>
    </main>
    <footer className="footer"><a className="brand" href="#top"><BrandMark/><span>{content.name.toUpperCase()}<small>ARCHITECTURE PORTFOLIO</small></span></a><span>© 2026 {content.name}</span><div className="footer-actions"><a href="/admin" className="admin-link">Admin</a><a href={content.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={17}/></a><a href={content.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={17}/></a><a href="#top" aria-label="Back to top"><ArrowUpRight size={18}/></a></div></footer>
    </div>
    <AnimatePresence>{activeProject&&<ProjectModal project={activeProject} close={()=>setActiveProject(null)}/>}</AnimatePresence>
  </>;
}

function App(){
 const {projects,loading}=usePortfolio(defaultProjects);
 const [content,setContent]=useState(defaultContent);
 useEffect(()=>{fetch("/api/content").then(r=>r.ok?r.json():defaultContent).then(c=>setContent({...defaultContent,...c})).catch(()=>{});},[]);
 const path=window.location.pathname.replace(/\/$/,"")||"/";
 const project=path.startsWith("/projects/")?projects.find(p=>p.id===path.split("/")[2]):null;
 useEffect(()=>{if(window.location.hash)requestAnimationFrame(()=>document.getElementById(window.location.hash.slice(1))?.scrollIntoView());},[]);
 useEffect(()=>{if(!loading&&(path==="/"||project))fetch("/api/view",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({page:path})}).catch(()=>{});},[loading,path]);
 return <>{path==="/admin"?<Admin4/>:path.startsWith("/projects/")?<ProjectPage project={project} loading={loading} Header={Header} content={content}/>:<Home projects={projects} content={content}/>} {path!=="/admin"&&<Assistant/>}</>;
}
createRoot(document.getElementById("root")).render(<App/>);
