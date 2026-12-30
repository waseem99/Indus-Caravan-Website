"""Offline dry run for JSON arrays from WordPress REST posts?_embed. No CMS writes."""
import json
import re
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.review = False
        self.hidden = 0

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style'):
            self.hidden += 1
        if tag not in ('p', 'br', 'strong', 'em', 'b', 'i'):
            self.review = True
        if tag in ('p', 'br', 'li', 'h2', 'h3'):
            self.parts.append('\n\n')

    def handle_endtag(self, tag):
        if tag in ('script', 'style'):
            self.hidden = max(0, self.hidden - 1)

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data)


def plan(posts):
    rows = []
    for post in posts:
        issues = []
        def extract(key):
            parser = Text()
            parser.feed(post.get(key, {}).get('rendered', ''))
            parser.close()
            if parser.review:
                issues.append('review markup in ' + key)
            return ''.join(parser.parts).strip()

        embedded = post.get('_embedded', {})
        terms = [t for group in embedded.get('wp:term', []) for t in group]
        categories = [t['name'] for t in terms if t.get('taxonomy') == 'category']
        authors = embedded.get('author') or [{}]
        url = urlsplit(post.get('link', ''))
        path = url.path
        slug = post.get('slug', '')
        data = dict(title=extract('title'), body=extract('content'), summary=extract('excerpt'),
                    byline=authors[0].get('name', ''), category=next(iter(categories), ''),
                    tags=[t['name'] for t in terms if t.get('taxonomy') == 'post_tag'],
                    sourcePath=path, slug=slug, _status='draft')
        if post.get('status') != 'publish' or post.get('content', {}).get('protected'):
            issues.append('restricted source')
        if not re.fullmatch('[a-z0-9]+(-[a-z0-9]+)*', slug) or len(slug) > 160:
            issues.append('invalid slug')
        if not re.fullmatch(r'/(?!/)[a-zA-Z0-9_./-]+', path) or '..' in path or url.query or url.fragment:
            issues.append('review permalink')
        if len(categories) > 1:
            issues.append('choose primary category')
        if len(data['summary']) > 360:
            issues.append('shorten summary')
        for key in ['title', 'body', 'summary', 'category', 'byline']:
            if not data[key]:
                issues.append('missing ' + key)
        if post.get('featured_media'):
            issues.append('map featured image')
        seo = post.get('yoast_head_json') or {}
        data.update(seoTitle=seo.get('title', ''), seoDescription=seo.get('description', ''))
        if not data['seoTitle'] or not data['seoDescription']:
            issues.append('check SEO')
        rows.append(dict(sourceID=post.get('id'), data=data, issues=issues))
    for key in ('sourceID', 'slug', 'sourcePath'):
        values = [row.get(key) if key == 'sourceID' else row['data'][key] for row in rows]
        counts = Counter(values)
        for row, value in zip(rows, values):
            if not value or counts[value] > 1:
                row['issues'].append('missing or duplicate ' + key)
    return rows


if __name__ == '__main__':
    rows = plan(json.loads(Path(sys.argv[1]).read_text(encoding='utf8')))
    # Only return counts. Source content and draft bodies stay in memory.
    print(json.dumps(dict(total=len(rows), flagged=sum(bool(r['issues']) for r in rows),
                          issues=Counter(i for r in rows for i in r['issues'])), indent=2))
