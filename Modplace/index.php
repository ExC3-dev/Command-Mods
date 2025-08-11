<?php
// File to store posts
$filename = 'posts.json';

// Load existing posts
$posts = file_exists($filename) ? json_decode(file_get_contents($filename), true) : [];

// API-based bad word filter
function cleanWithAPI($text) {
    $encoded = urlencode($text);
    $url = "https://www.purgomalum.com/service/plain?text=$encoded";

    $clean = @file_get_contents($url);
    if ($clean === false) return $text;
    return $clean;
}

// Handle new post
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['newpost'])) {
    $title = cleanWithAPI($_POST['title']);
    $description = cleanWithAPI($_POST['description']);
    $content = $_POST['content']; // DO NOT filter this

    $newPost = [
        'id' => uniqid(),
        'title' => $title,
        'description' => $description,
        'content' => $content,
        'likes' => 0,
        'dislikes' => 0,
        'voters' => [] // we'll store IPs or cookies here later
    ];

    $posts[] = $newPost;
    file_put_contents($filename, json_encode($posts, JSON_PRETTY_PRINT));
    header("Location: " . $_SERVER['PHP_SELF']);
    exit;
}

// Handle likes/dislikes
if (isset($_GET['action'], $_GET['id'])) {
    $id = $_GET['id'];
    $action = $_GET['action'];
    $userId = $_SERVER['REMOTE_ADDR'] . '_' . ($_COOKIE['user_vote'] ?? uniqid());

    foreach ($posts as &$post) {
        if ($post['id'] === $id) {
            if (!isset($post['voters'][$userId])) {
                $post['voters'][$userId] = $action;
                $post[$action . 's']++;
            } elseif ($post['voters'][$userId] !== $action) {
                $prev = $post['voters'][$userId];
                $post[$prev . 's']--;
                $post[$action . 's']++;
                $post['voters'][$userId] = $action;
            }
            break;
        }
    }

    file_put_contents($filename, json_encode($posts, JSON_PRETTY_PRINT));
    setcookie('user_vote', explode('_', $userId)[1], time() + 86400 * 30); // store user cookie
    header("Location: " . $_SERVER['PHP_SELF']);
    exit;
}
?>


<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Modplace</title>
    <style>
        
        body {
            font-family: sans-serif;
            max-width: 700px;
            margin: 10%;
            background-color: #212121;
            font-family: 'Courier New';
            color: white;
            text-align: center;
        }
        
        textarea, input {
            width: 100%;
        }
        
        .post {
            border: 1px solid #ccc;
            padding: 10px;
            margin: 10px 0;
        }
        
    </style>
</head>
<body>

<h1>Submit a New Post</h1>
<form method="POST">
    <input name="title" placeholder="Title" required><br><br>
    <input name="description" placeholder="Short Description"><br><br>
    <textarea name="content" placeholder="Main Content" rows="5" required></textarea><br><br>
    <button name="newpost">Publish</button>
</form>

<hr>

<h2>Published Posts</h2>
<?php foreach ($posts as $post): ?>
    <div class="post">
        <h3><?= htmlspecialchars($post['title']) ?></h3>
        <p><i><?= htmlspecialchars($post['description']) ?></i></p>
        <pre><?= htmlspecialchars($post['content']) ?></pre>
        <p>
            Likes <?= $post['likes'] ?> |
            Dislikes <?= $post['dislikes'] ?> |
            Score: <?= $post['likes'] - $post['dislikes'] ?>
        </p>
        <a href="?action=like&id=<?= $post['id'] ?>">👍</a> |
        <a href="?action=dislike&id=<?= $post['id'] ?>">👎</a>
    </div>
<?php endforeach; ?>

</body>
</html>
