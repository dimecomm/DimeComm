<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }

get_header();

$root_category = cgeh_get_category( 'coffee' );
$root_name     = $root_category ? $root_category->name : '커피';
$root_url      = $root_category ? get_category_link( $root_category->term_id ) : home_url( '/category/coffee/' );
$root_desc     = cgeh_category_description(
    $root_category,
    '커피를 처음 접하는 분부터 홈카페를 즐기는 분까지, 원두·도구·추출·커피문화를 주제별로 쉽게 찾을 수 있도록 정리한 커피 정보 가이드입니다.'
);

$category_fallbacks = array(
    'home-cafe'      => '집에서 커피를 더 맛있게 즐기기 위한 준비물, 추출 기초, 메뉴와 생활형 커피 가이드를 정리합니다.',
    'coffee-beans'   => '원두 종류, 산지별 맛 차이, 로스팅, 보관법과 취향에 맞는 원두 선택 기준을 정리합니다.',
    'coffee-tools'   => '그라인더, 드리퍼, 저울, 주전자와 커피머신 등 홈카페 도구의 역할과 선택 기준을 소개합니다.',
    'coffee-culture' => '나라와 지역마다 다른 커피 문화, 카페 이용 방식과 생활 속 커피 습관을 쉽게 소개합니다.',
);

$sections = array();
$shown_ids = array();
$root_id = $root_category ? (int) $root_category->term_id : 0;

foreach ( cgeh_category_slugs() as $slug => $fallback_name ) {
    $category = cgeh_get_category( $slug );
    if ( ! $category ) { continue; }
    $query = cgeh_recent_posts_query( $category->term_id, 4, array() );
    foreach ( $query->posts as $post ) { $shown_ids[] = $post->ID; }
    $sections[] = array(
        'slug' => $slug,
        'category' => $category,
        'name' => $category->name ?: $fallback_name,
        'description' => cgeh_category_description( $category, $category_fallbacks[ $slug ] ?? '' ),
        'url' => get_category_link( $category->term_id ),
        'query' => $query,
    );
}

$recommended = $root_id ? cgeh_recommended_posts( $root_id, $shown_ids, 8 ) : array();
?>
<main id="primary" class="cgeh-home" aria-labelledby="cgeh-home-title">
    <section class="cgeh-hero" aria-labelledby="cgeh-home-title">
        <div class="cgeh-kicker">CAFEGABIGA COFFEE GUIDE</div>
        <div class="cgeh-hero-heading">
            <div>
                <h1 id="cgeh-home-title"><?php echo esc_html( $root_name ); ?></h1>
                <p class="cgeh-root-description"><?php echo esc_html( $root_desc ); ?></p>
            </div>
            <a class="cgeh-root-link" href="<?php echo esc_url( $root_url ); ?>">커피 전체 글 보기 <span aria-hidden="true">→</span></a>
        </div>

        <?php if ( ! empty( $sections ) ) : ?>
            <nav class="cgeh-category-overview" aria-label="CAFEGABIGA 주요 카테고리">
                <?php foreach ( $sections as $section ) : ?>
                    <a class="cgeh-category-overview-item" href="<?php echo esc_url( $section['url'] ); ?>">
                        <span class="cgeh-category-overview-title"><?php echo esc_html( $section['name'] ); ?></span>
                        <span class="cgeh-category-overview-description"><?php echo esc_html( wp_html_excerpt( $section['description'], 88, '…' ) ); ?></span>
                    </a>
                <?php endforeach; ?>
            </nav>
        <?php endif; ?>
    </section>

    <?php foreach ( $sections as $section ) : ?>
        <section class="cgeh-category-section" id="<?php echo esc_attr( $section['slug'] ); ?>" aria-labelledby="cgeh-<?php echo esc_attr( $section['slug'] ); ?>-title">
            <div class="cgeh-section-heading">
                <div>
                    <h2 id="cgeh-<?php echo esc_attr( $section['slug'] ); ?>-title"><?php echo esc_html( $section['name'] ); ?></h2>
                    <p><?php echo esc_html( $section['description'] ); ?></p>
                </div>
                <a class="cgeh-more-link" href="<?php echo esc_url( $section['url'] ); ?>"><?php echo esc_html( $section['name'] ); ?> 전체 보기 <span aria-hidden="true">→</span></a>
            </div>

            <?php if ( $section['query']->have_posts() ) : ?>
                <div class="cgeh-card-grid">
                    <?php foreach ( $section['query']->posts as $post ) : ?>
                        <?php
                        $title   = get_the_title( $post );
                        $url     = get_permalink( $post );
                        $excerpt = wp_trim_words( wp_strip_all_tags( get_the_excerpt( $post ) ), 18, '…' );
                        ?>
                        <article class="cgeh-post-card">
                            <a class="cgeh-post-card-media" href="<?php echo esc_url( $url ); ?>" tabindex="-1" aria-hidden="true">
                                <?php if ( has_post_thumbnail( $post ) ) : ?>
                                    <?php echo get_the_post_thumbnail( $post, 'medium_large', array( 'loading' => 'lazy', 'decoding' => 'async', 'alt' => '' ) ); ?>
                                <?php else : ?>
                                    <span class="cgeh-post-card-placeholder" aria-hidden="true">CAFEGABIGA</span>
                                <?php endif; ?>
                            </a>
                            <div class="cgeh-post-card-body">
                                <time class="cgeh-post-date" datetime="<?php echo esc_attr( get_the_date( DATE_W3C, $post ) ); ?>"><?php echo esc_html( get_the_date( 'Y.m.d', $post ) ); ?></time>
                                <h3><a href="<?php echo esc_url( $url ); ?>"><?php echo esc_html( $title ); ?></a></h3>
                                <?php if ( $excerpt ) : ?><p><?php echo esc_html( $excerpt ); ?></p><?php endif; ?>
                            </div>
                        </article>
                    <?php endforeach; ?>
                </div>
            <?php else : ?>
                <p class="cgeh-empty">이 카테고리의 글을 준비하고 있습니다.</p>
            <?php endif; ?>
        </section>
    <?php endforeach; ?>

    <?php if ( ! empty( $recommended ) ) : ?>
        <section class="cgeh-recommended" aria-labelledby="cgeh-recommended-title">
            <div class="cgeh-section-heading cgeh-section-heading--compact">
                <div>
                    <h2 id="cgeh-recommended-title">추천 글</h2>
                    <p>처음 방문했다면 아래 글부터 읽어보세요.</p>
                </div>
            </div>

            <ol class="cgeh-recommended-list">
                <?php foreach ( $recommended as $index => $post ) : ?>
                    <li>
                        <a href="<?php echo esc_url( get_permalink( $post ) ); ?>">
                            <span class="cgeh-recommended-number" aria-hidden="true"><?php echo esc_html( str_pad( (string) ( $index + 1 ), 2, '0', STR_PAD_LEFT ) ); ?></span>
                            <span class="cgeh-recommended-copy">
                                <span class="cgeh-recommended-category"><?php echo esc_html( cgeh_post_category_label( $post->ID, $root_id ) ); ?></span>
                                <span class="cgeh-recommended-title"><?php echo esc_html( get_the_title( $post ) ); ?></span>
                            </span>
                            <span class="cgeh-recommended-arrow" aria-hidden="true">→</span>
                        </a>
                    </li>
                <?php endforeach; ?>
            </ol>
        </section>
    <?php endif; ?>
</main>
<?php get_footer();
