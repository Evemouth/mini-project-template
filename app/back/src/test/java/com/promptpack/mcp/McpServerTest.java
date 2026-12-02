package com.promptpack.mcp;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.promptpack.order.Order;
import com.promptpack.order.OrderItem;
import com.promptpack.order.OrderRepository;
import com.promptpack.order.OrderStatus;
import com.promptpack.pack.Pack;
import com.promptpack.pack.PackRepository;
import com.promptpack.security.JwtService;
import com.promptpack.user.Role;
import com.promptpack.user.User;
import com.promptpack.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

/**
 * Tests d'intégration du serveur MCP (Streamable-HTTP sur /mcp).
 * Vérifie le handshake initialize, la liste des outils et un appel tools/call.
 * Le profil "test" désactive MCP par défaut : on le réactive ici pour cette
 * classe (contexte Spring dédié grâce aux properties surchargées).
 */
@SpringBootTest(properties = {
        "spring.ai.mcp.server.enabled=true",
        "spring.ai.mcp.server.type=SYNC",
        "spring.ai.mcp.server.protocol=STREAMABLE",
        "spring.ai.mcp.server.name=promptpack",
        "spring.ai.mcp.server.version=1.0.0"
})
@AutoConfigureMockMvc
@Transactional
class McpServerTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    UserRepository users;

    @Autowired
    PackRepository packs;

    @Autowired
    OrderRepository orders;

    @Autowired
    JwtService jwt;

    String token;
    Pack skillPack;

    @BeforeEach
    void setup() {
        User agent = new User();
        agent.setEmail("agent-test@mcp.com");
        agent.setPasswordHash("x");
        agent.setRole(Role.USER);
        users.save(agent);
        token = jwt.generateToken("agent-test@mcp.com", "USER");
        skillPack = packs.findBySlug("skill-revue-code").orElseThrow();
    }

    /** Effectue le handshake MCP et retourne le session ID. */
    String initSession() throws Exception {
        MvcResult result = mvc.perform(post("/mcp")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept("application/json", "text/event-stream")
                        .content("{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"initialize\",\"params\":{\"protocolVersion\":\"2025-06-18\",\"capabilities\":{},\"clientInfo\":{\"name\":\"test\",\"version\":\"1.0\"}}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.serverInfo.name").value("promptpack"))
                .andReturn();
        String sessionId = result.getResponse().getHeader("Mcp-Session-Id");
        // notification initialized
        mvc.perform(post("/mcp")
                        .header("Authorization", "Bearer " + token)
                        .header("Mcp-Session-Id", sessionId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept("application/json", "text/event-stream")
                        .content("{\"jsonrpc\":\"2.0\",\"method\":\"notifications/initialized\"}"))
                .andExpect(status().isAccepted());
        return sessionId;
    }

    @Test
    void initializeReturnsServerInfo() throws Exception {
        mvc.perform(post("/mcp")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept("application/json", "text/event-stream")
                        .content("{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"initialize\",\"params\":{\"protocolVersion\":\"2025-06-18\",\"capabilities\":{},\"clientInfo\":{\"name\":\"t\",\"version\":\"1\"}}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.serverInfo.name").value("promptpack"))
                .andExpect(jsonPath("$.result.serverInfo.version").value("1.0.0"))
                .andExpect(jsonPath("$.result.capabilities.tools").exists())
                .andExpect(header().exists("Mcp-Session-Id"));
    }

    @Test
    void mcpEndpointRequiresAuthentication() throws Exception {
        mvc.perform(post("/mcp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept("application/json", "text/event-stream")
                        .content("{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"initialize\",\"params\":{\"protocolVersion\":\"2025-06-18\",\"capabilities\":{},\"clientInfo\":{\"name\":\"t\",\"version\":\"1\"}}}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void toolsListContainsAllFiveTools() throws Exception {
        String sessionId = initSession();
        mvc.perform(post("/mcp")
                        .header("Authorization", "Bearer " + token)
                        .header("Mcp-Session-Id", sessionId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept("application/json", "text/event-stream")
                        .content("{\"jsonrpc\":\"2.0\",\"id\":2,\"method\":\"tools/list\",\"params\":{}}"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("search_packs")))
                .andExpect(content().string(containsString("get_pack")))
                .andExpect(content().string(containsString("buy_pack")))
                .andExpect(content().string(containsString("download_pack")))
                .andExpect(content().string(containsString("my_packs")));
    }

    @Test
    void searchPacksReturnsCatalog() throws Exception {
        String sessionId = initSession();
        mvc.perform(post("/mcp")
                        .header("Authorization", "Bearer " + token)
                        .header("Mcp-Session-Id", sessionId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept("application/json", "text/event-stream")
                        .content("{\"jsonrpc\":\"2.0\",\"id\":3,\"method\":\"tools/call\",\"params\":{\"name\":\"search_packs\",\"arguments\":{\"query\":\"\",\"tag\":\"\",\"sort\":\"recent\"}}}"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("skill-revue-code")))
                .andExpect(content().string(containsString("slug")));
    }

    @Test
    void getPackReturnsDetail() throws Exception {
        String sessionId = initSession();
        mvc.perform(post("/mcp")
                        .header("Authorization", "Bearer " + token)
                        .header("Mcp-Session-Id", sessionId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept("application/json", "text/event-stream")
                        .content("{\"jsonrpc\":\"2.0\",\"id\":4,\"method\":\"tools/call\",\"params\":{\"name\":\"get_pack\",\"arguments\":{\"slug\":\"skill-revue-code\"}}}"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Skill revue de code")));
    }

    @Test
    void buyPackThenMyPacksThenDownload() throws Exception {
        String sessionId = initSession();

        // buy_pack
        mvc.perform(post("/mcp")
                        .header("Authorization", "Bearer " + token)
                        .header("Mcp-Session-Id", sessionId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept("application/json", "text/event-stream")
                        .content("{\"jsonrpc\":\"2.0\",\"id\":5,\"method\":\"tools/call\",\"params\":{\"name\":\"buy_pack\",\"arguments\":{\"slug\":\"skill-revue-code\"}}}"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("PAID")));

        // my_packs
        mvc.perform(post("/mcp")
                        .header("Authorization", "Bearer " + token)
                        .header("Mcp-Session-Id", sessionId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept("application/json", "text/event-stream")
                        .content("{\"jsonrpc\":\"2.0\",\"id\":6,\"method\":\"tools/call\",\"params\":{\"name\":\"my_packs\",\"arguments\":{}}}"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("skill-revue-code")));

        // download_pack
        mvc.perform(post("/mcp")
                        .header("Authorization", "Bearer " + token)
                        .header("Mcp-Session-Id", sessionId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept("application/json", "text/event-stream")
                        .content("{\"jsonrpc\":\"2.0\",\"id\":7,\"method\":\"tools/call\",\"params\":{\"name\":\"download_pack\",\"arguments\":{\"slug\":\"skill-revue-code\"}}}"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("revue de code")));
    }

    @Test
    void downloadPackWithoutPurchaseReturnsError() throws Exception {
        String sessionId = initSession();
        // Essayer de télécharger sans avoir acheté
        mvc.perform(post("/mcp")
                        .header("Authorization", "Bearer " + token)
                        .header("Mcp-Session-Id", sessionId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept("application/json", "text/event-stream")
                        .content("{\"jsonrpc\":\"2.0\",\"id\":8,\"method\":\"tools/call\",\"params\":{\"name\":\"download_pack\",\"arguments\":{\"slug\":\"prompts-expert-sql\"}}}"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("ERREUR")));
    }
}
