import unittest
from wp_review import plan


class Review(unittest.TestCase):
    def test_drafts(self):
        post = dict(id=1, status='publish', slug='walk', link='https://example.invalid/walk/',
                    title={'rendered':'A &amp; B'}, content={'rendered':'<p>A</p><p>B</p>'},
                    excerpt={'rendered':'Walk'}, yoast_head_json={'title':'A', 'description':'B'},
                    _embedded={'author':[{'name':'Test'}], 'wp:term':[[{'taxonomy':'category','name':'Trips'}]]})
        row, = plan([post])
        self.assertFalse(row['issues'])
        self.assertEqual(row['data']['_status'], 'draft')
        self.assertEqual(row['data']['title'], 'A & B')
        self.assertEqual(row['data']['body'], 'A\n\nB')
        a, b = plan([post, dict(post, status='private', content={'rendered':'<script>hidden</script>'})])
        self.assertIn('missing or duplicate sourcePath', a['issues'])
        self.assertIn('restricted source', b['issues'])
        self.assertFalse(b['data']['body'])


if __name__ == '__main__':
    unittest.main()
