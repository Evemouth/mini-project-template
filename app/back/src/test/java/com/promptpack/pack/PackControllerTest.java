package com.promptpack.pack;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PackControllerTest {

    @Autowired
    MockMvc mvc;

    final ObjectMapper om = new ObjectMapper();

    @Test
    @WithMockUser
    void listReturnsSeededPacks() throws Exception {
        mvc.perform(get("/api/packs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(6)))
                .andExpect(jsonPath("$[0].slug").isString())
                .andExpect(jsonPath("$[0].contentPath").doesNotExist());
    }

    @Test
    @WithMockUser
    void listFiltersByQuery() throws Exception {
        mvc.perform(get("/api/packs").param("query", "sql"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].slug", is("prompts-expert-sql")));
    }

    @Test
    @WithMockUser
    void listFiltersByTag() throws Exception {
        mvc.perform(get("/api/packs").param("tag", "java"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(org.hamcrest.Matchers.greaterThanOrEqualTo(2)));
    }

    @Test
    @WithMockUser
    void listSortsByPriceAscending() throws Exception {
        mvc.perform(get("/api/packs").param("sort", "prix_asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].prix", is(0.0)));
    }

    @Test
    @WithMockUser
    void detailReturnsPack() throws Exception {
        mvc.perform(get("/api/packs/skill-revue-code"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Skill revue de code")))
                .andExpect(jsonPath("$.description").isString())
                .andExpect(jsonPath("$.contentPath").doesNotExist());
    }

    @Test
    @WithMockUser
    void detailUnknownSlugReturns404() throws Exception {
        mvc.perform(get("/api/packs/inconnu"))
                .andExpect(status().isNotFound());
    }

    @Test
    @WithMockUser(roles = "USER")
    void adminEndpointForbiddenForUser() throws Exception {
        mvc.perform(post("/api/admin/packs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "name", "Test", "slug", "test", "description", "d",
                                "prix", 1, "contentPath", "test.md"))))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCanCreatePack() throws Exception {
        mvc.perform(post("/api/admin/packs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(om.writeValueAsString(Map.of(
                                "name", "Pack test", "slug", "pack-test-" + System.nanoTime(),
                                "description", "desc", "prix", 3, "tags", "test",
                                "contentPath", "test.md", "version", "1.0.0"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name", is("Pack test")));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCreateDuplicateSlugReturns409() throws Exception {
        String body = om.writeValueAsString(Map.of(
                "name", "Doublon", "slug", "skill-revue-code", "description", "d",
                "prix", 1, "contentPath", "x.md"));
        mvc.perform(post("/api/admin/packs").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict());
    }
}
