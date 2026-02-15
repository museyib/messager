package me.messager;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

@SpringBootApplication
@EnableCaching
public class MessagerApplication {

    public static void main(String[] args) {
        SpringApplication.run(MessagerApplication.class, args);
    }

}
