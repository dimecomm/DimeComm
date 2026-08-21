<?php
/**
 * Plugin Name: CAFEGABIGA Editorial Home
 * Description: Replaces the default latest-posts homepage with a curated category-first editorial homepage for CAFEGABIGA.
 * Version: 1.0.0
 * Author: DimeComm
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * Text Domain: cafegabiga-editorial-home
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

define( 'CGEH_VERSION', '1.0.0' );
define( 'CGEH_PATH', plugin_dir_path( __FILE__ ) );
define( 'CGEH_URL', plugin_dir_url( __FILE__ ) );

function cgeh_category_slugs() {
    return array(
        'home-cafe'      => '홈카페',
        'coffee-beans'   => '커피원두',
        'coffee-tools'   => '커피도구',
        'coffee-culture' => '커피문화',
    );
}

function cgeh_use_editorial_home_template( $template ) {
    if ( is_home() && is_front_page() ) {
        $custom_template = CGEH_PATH . 'templates/editorial-home.php';
        if ( file_exists( $custom_template ) ) {
            return $custom_template;
        }
    }
    return $template;
}
add_filter( 'template_include', 'cgeh_use_editorial_home_template', 99 );

function cgeh_enqueue_assets() {
    if ( ! ( is_home() && is_front_page() ) ) {
        return;
    }
    wp_enqueue_style(
        'cafegabiga-editorial-home',
        CGEH_URL . 'assets/editorial-home.css',
        array(),
        CGEH_VERSION
    );
}
add_action( 'wp_enqueue_scripts', 'cgeh_enqueue_assets' );

function cgeh_get_category( $slug ) {
    $category = get_category_by_slug( $slug );
    return $category instanceof WP_Term ? $category : null;
}

function cgeh_category_description( $category, $fallback = '' ) {
    if ( $category && ! empty( $category->description ) ) {
        return trim( wp_strip_all_tags( $category->description ) );
    }
    return $fallback;
}

function cgeh_recent_posts_query( $category_id, $limit = 4, $exclude = array() ) {
    return new WP_Query(
        array(
            'post_type'           => 'post',
            'post_status'         => 'publish',
            'posts_per_page'      => absint( $limit ),
            'cat'                 => absint( $category_id ),
            'post__not_in'        => array_map( 'absint', $exclude ),
            'ignore_sticky_posts' => true,
            'no_found_rows'       => true,
        )
    );
}

function cgeh_recommended_posts( $root_category_id, $exclude = array(), $limit = 8 ) {
    $limit   = max( 1, absint( $limit ) );
    $exclude = array_values( array_unique( array_map( 'absint', $exclude ) ) );
    $results = array();
    $seen    = $exclude;
    $sticky  = array_values( array_diff( array_map( 'absint', (array) get_option( 'sticky_posts', array() ) ), $exclude ) );

    if ( ! empty( $sticky ) ) {
        $sticky_query = new WP_Query(
            array(
                'post_type'           => 'post',
                'post_status'         => 'publish',
                'posts_per_page'      => $limit,
                'post__in'            => $sticky,
                'cat'                 => absint( $root_category_id ),
                'orderby'             => 'post__in',
                'ignore_sticky_posts' => true,
                'no_found_rows'       => true,
            )
        );
        foreach ( $sticky_query->posts as $post ) {
            $results[] = $post;
            $seen[]    = $post->ID;
        }
    }

    $remaining = $limit - count( $results );
    if ( $remaining > 0 ) {
        $fallback_query = new WP_Query(
            array(
                'post_type'           => 'post',
                'post_status'         => 'publish',
                'posts_per_page'      => $remaining,
                'cat'                 => absint( $root_category_id ),
                'post__not_in'        => array_values( array_unique( $seen ) ),
                'ignore_sticky_posts' => true,
                'no_found_rows'       => true,
            )
        );
        $results = array_merge( $results, $fallback_query->posts );
    }

    return array_slice( $results, 0, $limit );
}

function cgeh_post_category_label( $post_id, $root_category_id ) {
    $categories = get_the_category( $post_id );
    foreach ( $categories as $category ) {
        if ( (int) $category->term_id !== (int) $root_category_id && (int) $category->parent === (int) $root_category_id ) {
            return $category->name;
        }
    }
    foreach ( $categories as $category ) {
        if ( (int) $category->term_id !== (int) $root_category_id ) {
            return $category->name;
        }
    }
    return '커피';
}

function cgeh_output_collection_schema() {
    if ( ! ( is_home() && is_front_page() ) ) {
        return;
    }

    $root = cgeh_get_category( 'coffee' );
    $description = cgeh_category_description(
        $root,
        '커피를 처음 접하는 분부터 홈카페를 즐기는 분까지, 원두·도구·추출·커피문화를 주제별로 쉽게 찾을 수 있도록 정리한 CAFEGABIGA 커피 가이드입니다.'
    );

    $schema = array(
        '@context'    => 'https://schema.org',
        '@type'       => 'CollectionPage',
        'name'        => 'CAFEGABIGA 커피 가이드',
        'description' => $description,
        'url'         => home_url( '/' ),
        'isPartOf'    => array(
            '@type' => 'WebSite',
            'name'  => get_bloginfo( 'name' ),
            'url'   => home_url( '/' ),
        ),
    );

    echo '<script type="application/ld+json">' . wp_json_encode( $schema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES ) . '</script>' . "\n";
}
add_action( 'wp_head', 'cgeh_output_collection_schema', 20 );
