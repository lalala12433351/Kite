import Link from 'next/link';

export default function BlogPostNotFound() {
  return (
    <div className="content-box news-detail inside-page">
      <div className="content-block">
        <p>Post not found</p>
        <Link href="/blog">View all articles</Link>
      </div>
    </div>
  );
}
