package com.grievancehub.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Binds {@code app.cloudinary.*} properties from application.properties.
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "app.cloudinary")
public class CloudinaryProperties {

    /** Cloudinary cloud name (env: CLOUDINARY_CLOUD_NAME). */
    private String cloudName = "";

    /** Cloudinary API key (env: CLOUDINARY_API_KEY). */
    private String apiKey = "";

    /** Cloudinary API secret used for signature generation (env: CLOUDINARY_API_SECRET). */
    private String apiSecret = "";
}
