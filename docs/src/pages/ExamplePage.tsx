import { Link, useParams } from 'react-router-dom';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import { guidance } from '../examples/guidance';
import { examples } from '../examples/registry';
import ExamplePreview from '../components/ExamplePreview';
import PropsTable from '../components/PropsTable';
import NotFound from './NotFound';
import { packageVersion } from '../version';
import { categories, categoryOf } from '../navigation';
import { exampleRelease } from '../versions';

export default function ExamplePage() {
  const { id } = useParams();
  const example = examples.find(item => item.id === id);
  if (!example) return <NotFound />;
  const release = exampleRelease(example.id);
  const { mistakes, related } = guidance[example.id];
  const category = categoryOf(`/examples/${example.id}`)!;
  const order = categories.flatMap(item => item.pages), pages = related.map(path => order.find(page => page.to === path)!), next = order[(order.findIndex(page => page.to === `/examples/${example.id}`) + 1) % order.length];
  return <article key={example.id}>
    <div className="breadcrumb"><Link to="/docs">Documentation</Link><span>/</span><span>{category.title}</span><span>/</span><strong>{example.shortTitle}</strong></div>
    <header className="page-heading">{release && <p className="example-tag"><Link className="example-release" to={`/releases/${release.version}`}>{release.version === packageVersion ? 'New in' : 'Since'} v{release.version}</Link></p>}
      <h1>{example.title}</h1><p>{example.description}</p>
      <div className="tag-list">{example.tags.map(tag => <span key={tag}><CheckCircle2 size={13} />{tag}</span>)}</div>
    </header>
    <div className="section-heading" id="playground"><h2>Try it out</h2><span>Explore the grid, then take a look at the code.</span></div>
    <ExamplePreview example={example} />
    <section className="doc-section" id="how-it-works"><h2>Things to try</h2>
      <ul className="try-list">{example.instructions.map(instruction => <li key={instruction}><CheckCircle2 size={18} /><span>{instruction}</span></li>)}</ul>
    </section>
    <section className="doc-section" id="key-props"><div className="section-heading"><h2>Props and options</h2><Link to="/api">Full API reference</Link></div><PropsTable rows={example.props} /></section>
    <section className="doc-section" id="mistakes"><h2>Common mistakes</h2>
      <dl className="mistakes">{mistakes.map(({ problem, fix }) => <div key={problem}><dt>{problem}</dt><dd>{fix}</dd></div>)}</dl></section>
    <section className="doc-section" id="related"><h2>Related</h2>
      <ul className="related">{pages.map(page => <li key={page.to}><Link to={page.to}><page.icon size={18} aria-hidden="true" /><span><strong>{page.title}</strong>{page.text}</span></Link></li>)}</ul></section>
    <div className="next-page"><div><BookOpen size={20} /><span>Keep exploring</span></div><Link to={next.to}>{next.title}</Link></div>
  </article>;
}
